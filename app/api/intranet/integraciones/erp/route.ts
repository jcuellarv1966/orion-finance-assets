import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/claims";
import { datosEventoErp, validarSolicitudErp } from "@/lib/domain/erp";
import { erpConfigurado } from "@/lib/integrations/erp";
import { correlationIdDesde, crearEvento } from "@/lib/integrations/governance";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};
const ROLES = ["admin", "operations"] as const;

/** INT-03 · Encola un evento para el ERP; el worker lo despacha con idempotencia. */
export async function POST(request: Request) {
  const claims = await requireRole(ROLES);
  if (!claims) {
    return NextResponse.json({ ok: false, message: "Rol no autorizado." }, { status: 401, headers: NO_STORE });
  }
  if (claims.aal !== "aal2") {
    return NextResponse.json({ ok: false, message: "Se requiere MFA (aal2)." }, { status: 403, headers: NO_STORE });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Solicitud no válida." }, { status: 400, headers: NO_STORE });
  }

  const validacion = validarSolicitudErp(payload);
  if (!validacion.ok) {
    return NextResponse.json(
      { ok: false, error: validacion.error, message: validacion.message },
      { status: 400, headers: NO_STORE },
    );
  }

  const correlationId = correlationIdDesde(request.headers);
  const evento = crearEvento({
    type: "erp.sync",
    source: "orion:intranet",
    data: datosEventoErp(validacion.value),
    correlation_id: correlationId,
  });

  const admin = createAdminClient();
  const { error } = await admin.schema("app").from("notification_outbox").insert({
    kind: "erp_sync",
    recipient: "",
    payload: { evento },
    correlation_id: evento.correlation_id,
    event_id: evento.event_id,
  });
  if (error) {
    return NextResponse.json({ ok: false, message: "No se pudo encolar el evento ERP." }, { status: 502, headers: NO_STORE });
  }

  void registrarEventoIntranet({
    accion: "erp.enqueue",
    actor: claims.sub,
    entityId: validacion.value.entity_id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: evento.correlation_id,
  });

  return NextResponse.json(
    {
      ok: true,
      event_id: evento.event_id,
      correlation_id: evento.correlation_id,
      destino: erpConfigurado() ? "configurado" : "pendiente_de_credenciales",
    },
    { headers: NO_STORE },
  );
}
