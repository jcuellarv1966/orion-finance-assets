import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * INT-02 · CRM institucional (S3-09).
 *
 * Salida: la inscripción se publica por REST JSON con clave de idempotencia
 * determinista. Entrada: webhooks firmados HMAC-SHA256. Supabase sigue siendo
 * la fuente de verdad; el CRM se sincroniza, no se duplica.
 */

export type RegistroCrm = {
  source: string;
  event_id: string;
  full_name: string;
  email: string;
  status: "confirmed" | "waitlist";
  consent: boolean;
};

export function crmConfigurado(): boolean {
  return Boolean(valor("CRM_API_URL") && valor("CRM_API_TOKEN"));
}

function valor(name: string): string {
  return (process.env[name] ?? "").trim();
}

export function claveIdempotencia(r: RegistroCrm): string {
  return createHash("sha256")
    .update(`${r.event_id}|${r.email.toLowerCase().trim()}`)
    .digest("hex");
}

export async function enviarRegistroCrm(
  registro: RegistroCrm,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  if (!crmConfigurado()) {
    throw new Error("CRM_API_URL/CRM_API_TOKEN no configurados: queda pendiente de reintento.");
  }
  const respuesta = await fetcher(valor("CRM_API_URL"), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${valor("CRM_API_TOKEN")}`,
      "x-idempotency-key": claveIdempotencia(registro),
    },
    body: JSON.stringify(registro),
    signal: AbortSignal.timeout(10_000),
  });
  if (!respuesta.ok) {
    throw new Error(`CRM respondió HTTP ${respuesta.status}`);
  }
}

/** Verificación del webhook entrante en tiempo constante. */
export function verificarFirmaCrm(
  cuerpo: string,
  firma: string | null,
  secreto?: string,
): boolean {
  if (!secreto || !firma) return false;
  const recibida = firma.replace(/^sha256=/, "").trim();
  const esperada = createHmac("sha256", secreto).update(cuerpo).digest("hex");
  const a = Buffer.from(esperada, "utf8");
  const b = Buffer.from(recibida, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
