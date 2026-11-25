import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/claims";
import { esUuid } from "@/lib/domain/documentos";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};
const ROLES_INTERNOS = ["admin", "compliance", "operations"] as const;

type ResultadoRpc = { ok: boolean; error?: string; period?: string };

/** Aprueba un cierre mensual (UC-06) con rol interno y aal2. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const claims = await requireRole(ROLES_INTERNOS);
  if (!claims) {
    return NextResponse.json({ ok: false, message: "Rol no autorizado." }, { status: 401, headers: NO_STORE });
  }
  if (claims.aal !== "aal2") {
    return NextResponse.json({ ok: false, message: "Se requiere MFA (aal2)." }, { status: 403, headers: NO_STORE });
  }

  const { id } = await params;
  if (!esUuid(id)) {
    return NextResponse.json({ ok: false, message: "Identificador no válido." }, { status: 400, headers: NO_STORE });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.schema("app").rpc("approve_statement", { p_id: id });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo aprobar el cierre." },
      { status: 502, headers: NO_STORE },
    );
  }

  const resultado = data as ResultadoRpc | null;
  if (!resultado?.ok) {
    const codigo = resultado?.error ?? "unknown";
    return NextResponse.json(
      { ok: false, error: codigo, message: "No se pudo aprobar el cierre." },
      { status: codigo === "not_found" ? 404 : 400, headers: NO_STORE },
    );
  }

  void registrarEventoIntranet({
    accion: "report.approve",
    actor: claims.sub,
    entityId: id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return NextResponse.json({ ok: true, id, period: resultado.period }, { headers: NO_STORE });
}
