import { createHash, randomUUID } from "node:crypto";

/** P-11 · Sobre de evento común para todas las integraciones (S9). */
export type EventoIntegracion = {
  event_id: string;
  type: string;
  occurred_at: string;
  source: string;
  correlation_id: string;
  data: Record<string, unknown>;
};

export function correlationIdDesde(headers?: Headers): string {
  const valor = headers?.get("x-correlation-id")?.trim();
  return valor && valor.length <= 80 ? valor : randomUUID();
}

export function crearEvento(params: {
  type: string;
  source: string;
  data: Record<string, unknown>;
  correlation_id?: string | null;
  event_id?: string;
  ahora?: Date;
}): EventoIntegracion {
  return {
    event_id: params.event_id ?? randomUUID(),
    type: params.type,
    occurred_at: (params.ahora ?? new Date()).toISOString(),
    source: params.source,
    correlation_id:
      params.correlation_id && params.correlation_id.trim()
        ? params.correlation_id.trim().slice(0, 80)
        : randomUUID(),
    data: params.data,
  };
}

/** Llave determinista: el mismo evento contra el mismo destino nunca se duplica. */
export function claveIdempotencia(evento: EventoIntegracion, destino = ""): string {
  return createHash("sha256")
    .update(`${evento.event_id}|${destino.toLowerCase().trim()}`)
    .digest("hex");
}

/** Cuerpo de error estándar: code, message y correlation_id. */
export function cuerpoErrorIntegracion(
  code: string,
  message: string,
  correlation_id: string,
): { ok: false; code: string; message: string; correlation_id: string } {
  return { ok: false, code, message, correlation_id };
}
