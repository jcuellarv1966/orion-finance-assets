import { claveIdempotencia, type EventoIntegracion } from "./governance";

/** INT-03 · ERP/contabilidad (S9). Endpoint REST con token de servicio. */
export function erpConfigurado(): boolean {
  return Boolean(valor("ERP_API_URL") && valor("ERP_API_TOKEN"));
}

function valor(name: string): string {
  return (process.env[name] ?? "").trim();
}

export async function enviarEventoErp(
  evento: EventoIntegracion,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  if (!erpConfigurado()) {
    throw new Error("ERP_API_URL/ERP_API_TOKEN no configurados: queda pendiente de reintento.");
  }
  const respuesta = await fetcher(valor("ERP_API_URL"), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${valor("ERP_API_TOKEN")}`,
      "x-idempotency-key": claveIdempotencia(evento, "erp"),
      "x-correlation-id": evento.correlation_id,
    },
    body: JSON.stringify(evento),
    signal: AbortSignal.timeout(10_000),
  });
  if (!respuesta.ok) {
    throw new Error(`ERP respondió HTTP ${respuesta.status}`);
  }
}
