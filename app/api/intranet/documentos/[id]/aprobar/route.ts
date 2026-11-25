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
const ROLES_APROBADORES = ["admin", "compliance", "operations"] as const;

type ResultadoRpc = { ok: boolean; error?: string };

/** P-02/P-04: aprobación restringida a roles internos. Doble validación:
 *  requireRole() en servidor y private.has_good_role() dentro de la RPC. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const claims = await requireRole(ROLES_APROBADORES);
  if (!claims) {
    return NextResponse.json(
      { ok: false, message: "Rol no autorizado para aprobar." },
      { status: 401, headers: NO_STORE },
    );
  }

  const { id } = await params;
  if (!esUuid(id)) {
    return NextResponse.json(
      { ok: false, error: "invalid_id", message: "Identificador no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.schema("app").rpc("approve_document", {
    p_id: id,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo aprobar el documento." },
      { status: 502, headers: NO_STORE },
    );
  }

  const resultado = data as ResultadoRpc | null;
  if (!resultado?.ok) {
    const noEncontrado = resultado?.error === "not_found";
    return NextResponse.json(
      { ok: false, error: resultado?.error ?? "unknown", message: "No se pudo aprobar." },
      { status: noEncontrado ? 404 : 403, headers: NO_STORE },
    );
  }

  void registrarEventoIntranet({
    accion: "document.approve",
    actor: claims.sub,
    entityId: id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return NextResponse.json({ ok: true, id }, { headers: NO_STORE });
}
