import { createAdminClient } from "@/lib/supabase/admin";
import { isServerOnlyKey } from "@/lib/env";

/**
 * Registra eventos de autenticación en audit.audit_log. Es best-effort: si la
 * clave de servicio no está configurada (entorno local sin stack levantado),
 * el flujo de login no se bloquea.
 */
export async function registrarEventoAuth(params: {
  accion: "login" | "logout" | "mfa_enroll" | "mfa_verify";
  actor?: string | null;
  ip?: string | null;
  correlationId?: string | null;
}): Promise<void> {
  if (!isServerOnlyKey(process.env.SUPABASE_SERVICE_ROLE_KEY)) return;

  try {
    const admin = createAdminClient();
    // La tabla vive en el esquema `audit`, no en `public`.
    await admin.schema("audit").from("audit_log").insert({
      actor: params.actor ?? "anónimo",
      action: params.accion,
      entity: "auth.session",
      entity_id: params.actor ?? null,
      ip: params.ip ?? null,
      correlation_id: params.correlationId ?? null,
    });
  } catch {
    // La auditoría no debe impedir el acceso; el error se registra en logs.
    console.warn("ORIÓN: no se pudo registrar el evento de autenticación");
  }
}
