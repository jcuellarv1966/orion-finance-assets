import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/claims";
import { datosComprobanteSunat, validarSolicitudEmision } from "@/lib/domain/sunat";
import { correlationIdDesde, crearEvento } from "@/lib/integrations/governance";
import { sunatConfigurado } from "@/lib/integrations/sunat";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};
const ROLES = ["admin", "compliance"] as const;

/** INT-04 · Encola la emisión de un comprobante; exige aprobación del Administrador. */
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

  const validacion = validarSolicitudEmision(payload);
  if (!validacion.ok) {
    return NextResponse.json(
      { ok: false, error: validacion.error, message: validacion.message },
      { status: 400, headers: NO_STORE },
    );
  }

  const correlationId = correlationIdDesde(request.headers);
  const evento = crearEvento({
    type: "sunat.invoice",
    source: "orion:intranet",
    data: datosComprobanteSunat(validacion.value),
    correlation_id: correlationId,
  });

  const admin = createAdminClient();
  const { error } = await admin.schema("app").from("notification_outbox").insert({
    kind: "sunat_invoice",
    recipient: "",
    payload: { evento },
    correlation_id: evento.correlation_id,
    event_id: evento.event_id,
  });
  if (error) {
    return NextResponse.json({ ok: false, message: "No se pudo encolar el comprobante." }, { status: 502, headers: NO_STORE });
  }

  void registrarEventoIntranet({
    accion: "sunat.enqueue",
    actor: claims.sub,
    entityId: validacion.value.cliente_id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: evento.correlation_id,
  });

  return NextResponse.json(
    {
      ok: true,
      event_id: evento.event_id,
      correlation_id: evento.correlation_id,
      destino: sunatConfigurado() ? "configurado" : "pendiente_de_credenciales",
    },
    { headers: NO_STORE },
  );
}
