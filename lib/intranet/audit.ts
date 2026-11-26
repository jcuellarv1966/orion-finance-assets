import { createAdminClient } from "@/lib/supabase/admin";
import { isServerOnlyKey } from "@/lib/env";

/** Auditoría de operaciones internas en audit.audit_log. Best-effort: la
 *  ausencia de credenciales locales no debe impedir gestionar documentos. */
export async function registrarEventoIntranet(params: {
  accion:
    | "document.register"
    | "document.approve"
    | "kyc.submit"
    | "kyc.approve"
    | "kyc.reject"
    | "sab.import"
    | "sab.reconcile"
    | "report.approve"
    | "report.download"
    | "mandate_sign"
    | "support_ticket_create"
    | "sab.sync"
    | "erp.enqueue"
    | "sunat.enqueue";
  actor: string;
  entityId: string;
  entidad?: string;
  ip?: string | null;
  correlationId?: string | null;
}): Promise<void> {
  if (!isServerOnlyKey(process.env.SUPABASE_SERVICE_ROLE_KEY)) return;

  try {
    const admin = createAdminClient();
    await admin.schema("audit").from("audit_log").insert({
      actor: params.actor,
      action: params.accion,
      entity:
        params.entidad ??
        (params.accion.startsWith("kyc.")
          ? "app.kyc_records"
          : params.accion.startsWith("sab.")
            ? "app.sab_extract"
            : params.accion.startsWith("report.")
              ? "app.account_statements"
              : params.accion.startsWith("erp.") || params.accion.startsWith("sunat.")
                ? "app.notification_outbox"
                : "app.documents"),
      entity_id: params.entityId,
      ip: params.ip ?? null,
      correlation_id: params.correlationId ?? null,
    });
  } catch {
    console.warn("ORIÓN: no se pudo registrar el evento de intranet");
  }
}
