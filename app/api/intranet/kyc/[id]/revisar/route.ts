import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/claims";
import { esUuid } from "@/lib/domain/documentos";
import { validarRevisionKyc } from "@/lib/domain/kyc";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};
const ROLES_APROBADORES = ["admin", "compliance", "operations"] as const;

type ResultadoRpc = { ok: boolean; status?: string; error?: string };

/** UC-04 · aprobación o rechazo con aal2 y doble control de rol. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const claims = await requireRole(ROLES_APROBADORES);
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

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Solicitud no válida." }, { status: 400, headers: NO_STORE });
  }

  const validacion = validarRevisionKyc(payload);
  if (!validacion.ok) {
    return NextResponse.json(
      { ok: false, error: validacion.error, message: validacion.message },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.schema("app").rpc("review_kyc", {
    p_kyc_id: id,
    p_approve: validacion.value.accion === "approve",
    p_gafi: validacion.value.gafi,
    p_ofac: validacion.value.ofac,
    p_reason: validacion.value.razon,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo revisar el expediente." },
      { status: 502, headers: NO_STORE },
    );
  }

  const resultado = data as ResultadoRpc | null;
  if (!resultado?.ok) {
    const codigo = resultado?.error ?? "unknown";
    const estado =
      codigo === "mfa_required" || codigo === "forbidden" ? 403
      : codigo === "not_found" ? 404
      : 400;
    return NextResponse.json(
      { ok: false, error: codigo, message: "No se pudo completar la revisión." },
      { status: estado, headers: NO_STORE },
    );
  }

  void registrarEventoIntranet({
    accion: validacion.value.accion === "approve" ? "kyc.approve" : "kyc.reject",
    actor: claims.sub,
    entityId: id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return NextResponse.json(
    { ok: true, status: resultado.status },
    { headers: NO_STORE },
  );
}
