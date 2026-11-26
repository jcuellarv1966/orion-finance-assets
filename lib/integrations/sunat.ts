import { claveIdempotencia, type EventoIntegracion } from "./governance";

/** INT-04 · Facturación electrónica y SUNAT (S9). Sin pasarela de pago. */
export function sunatConfigurado(): boolean {
  return Boolean(valor("SUNAT_API_URL") && valor("SUNAT_API_TOKEN") && valor("SUNAT_RUC"));
}

function valor(name: string): string {
  return (process.env[name] ?? "").trim();
}

export async function enviarComprobanteSunat(
  evento: EventoIntegracion,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  if (!sunatConfigurado()) {
    throw new Error(
      "SUNAT_API_URL/SUNAT_API_TOKEN/SUNAT_RUC no configurados: queda pendiente de reintento.",
    );
  }
  const respuesta = await fetcher(valor("SUNAT_API_URL"), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${valor("SUNAT_API_TOKEN")}`,
      "x-idempotency-key": claveIdempotencia(evento, "sunat"),
      "x-correlation-id": evento.correlation_id,
    },
    body: JSON.stringify({
      ...evento,
      data: { ...evento.data, ruc_emisor: valor("SUNAT_RUC") },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!respuesta.ok) {
    throw new Error(`SUNAT respondió HTTP ${respuesta.status}`);
  }
}
