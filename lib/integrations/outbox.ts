import type { createAdminClient } from "@/lib/supabase/admin";
import type { CorreoSeminario } from "@/lib/integrations/mailer";
import type { RegistroCrm } from "@/lib/integrations/crm";
import type { EventoIntegracion } from "@/lib/integrations/governance";

/**
 * FR-X04 · despacho de la cola de integraciones (S3-08 / S3-09).
 *
 * La inscripción pública solo encola. Este worker, protegido por CRON_SECRET,
 * reintenta con backoff y marca `failed` tras agotar los intentos, sin perder
 * nunca el evento original.
 */

export type TipoMensaje =
  | "seminar_confirmation"
  | "crm_registration"
  | "erp_sync"
  | "sunat_invoice";

export type FilaOutbox = {
  id: number;
  kind: TipoMensaje;
  recipient: string;
  subject: string | null;
  payload: unknown;
  attempts: number;
  correlation_id?: string | null;
  event_id?: string | null;
};

export type GatewayOutbox = {
  listarPendientes(limite: number, ahoraISO: string): Promise<FilaOutbox[]>;
  marcarEnviado(id: number, ahoraISO: string): Promise<void>;
  registrarIntento(
    id: number,
    attempts: number,
    error: string,
    siguienteISO: string,
    agotado: boolean,
  ): Promise<void>;
};

export type Manejadores = {
  seminar_confirmation: (fila: FilaOutbox) => Promise<void>;
  crm_registration: (fila: FilaOutbox) => Promise<void>;
  erp_sync: (fila: FilaOutbox) => Promise<void>;
  sunat_invoice: (fila: FilaOutbox) => Promise<void>;
};

export type ResultadoDespacho = {
  procesados: number;
  enviados: number;
  fallidos: number;
  agotados: number;
};

export const MAX_INTENTOS = 5;
export const LIMITE_POR_EJECUCION = 50;

export function siguienteIntento(attempts: number, ahora: Date): string {
  const segundos = Math.min(60 * (attempts + 1) ** 2, 3600);
  return new Date(ahora.getTime() + segundos * 1000).toISOString();
}

export async function despacharPendientes(
  gateway: GatewayOutbox,
  manejadores: Manejadores,
  opciones: { ahora?: Date; limite?: number; maxIntentos?: number } = {},
): Promise<ResultadoDespacho> {
  const ahora = opciones.ahora ?? new Date();
  const limite = opciones.limite ?? LIMITE_POR_EJECUCION;
  const maxIntentos = opciones.maxIntentos ?? MAX_INTENTOS;
  const resultado: ResultadoDespacho = {
    procesados: 0,
    enviados: 0,
    fallidos: 0,
    agotados: 0,
  };

  const filas = await gateway.listarPendientes(limite, ahora.toISOString());
  for (const fila of filas) {
    resultado.procesados += 1;
    try {
      await manejadores[fila.kind](fila);
      await gateway.marcarEnviado(fila.id, ahora.toISOString());
      resultado.enviados += 1;
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : "Error desconocido";
      const attempts = fila.attempts + 1;
      const agotado = attempts >= maxIntentos;
      await gateway.registrarIntento(
        fila.id,
        attempts,
        mensaje,
        siguienteIntento(attempts, ahora),
        agotado,
      );
      resultado.fallidos += 1;
      if (agotado) resultado.agotados += 1;
    }
  }
  return resultado;
}

function objeto(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Payload de la cola no válido");
  }
  return value as Record<string, unknown>;
}

export function comoCorreo(fila: FilaOutbox): CorreoSeminario {
  const p = objeto(fila.payload);
  if (!fila.recipient || typeof p.full_name !== "string" || typeof p.event_title !== "string") {
    throw new Error("Correo de seminario incompleto");
  }
  const estado = p.status === "waitlist" ? "waitlist" : "confirmed";
  return {
    to: fila.recipient,
    subject: fila.subject ?? `Confirmación de inscripción: ${p.event_title}`,
    fullName: p.full_name,
    eventTitle: p.event_title,
    startsAt: typeof p.starts_at === "string" ? p.starts_at : "",
    status: estado,
  };
}

export function comoRegistroCrm(fila: FilaOutbox): RegistroCrm {
  const p = objeto(fila.payload);
  if (
    typeof p.event_id !== "string" ||
    typeof p.full_name !== "string" ||
    typeof p.email !== "string"
  ) {
    throw new Error("Registro de CRM incompleto");
  }
  return {
    source: typeof p.source === "string" ? p.source : "ORION_WEB",
    event_id: p.event_id,
    full_name: p.full_name,
    email: p.email,
    status: p.status === "waitlist" ? "waitlist" : "confirmed",
    consent: p.consent === true,
  };
}

/** P-11 · valida y reconstruye el sobre común almacenado en el payload. */
export function comoEventoIntegracion(fila: FilaOutbox): EventoIntegracion {
  const p = objeto(fila.payload);
  const valor = p.evento;
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) {
    throw new Error("Evento de integración incompleto");
  }
  const evento = valor as Record<string, unknown>;
  if (
    typeof evento.event_id !== "string" ||
    typeof evento.type !== "string" ||
    typeof evento.occurred_at !== "string" ||
    typeof evento.source !== "string" ||
    typeof evento.correlation_id !== "string" ||
    typeof evento.data !== "object" ||
    evento.data === null ||
    Array.isArray(evento.data)
  ) {
    throw new Error("Evento de integración incompleto");
  }
  return evento as unknown as EventoIntegracion;
}

/** Adaptador al cliente administrador; la tabla solo es accesible por service_role. */
export function crearGatewaySupabase(
  client: ReturnType<typeof createAdminClient>,
): GatewayOutbox {
  const tabla = () => client.schema("app").from("notification_outbox");
  return {
    async listarPendientes(limite, ahoraISO) {
      const { data, error } = await tabla()
        .select("id, kind, recipient, subject, payload, attempts, correlation_id, event_id")
        .eq("status", "pending")
        .lte("next_attempt_at", ahoraISO)
        .order("next_attempt_at", { ascending: true })
        .limit(limite);
      if (error) throw new Error(error.message);
      return (data ?? []) as FilaOutbox[];
    },
    async marcarEnviado(id, ahoraISO) {
      const { error } = await tabla()
        .update({ status: "sent", sent_at: ahoraISO })
        .eq("id", id);
      if (error) throw new Error(error.message);
    },
    async registrarIntento(id, attempts, error, siguienteISO, agotado) {
      const { error: fallo } = await tabla()
        .update({
          attempts,
          last_error: error.slice(0, 500),
          next_attempt_at: siguienteISO,
          status: agotado ? "failed" : "pending",
        })
        .eq("id", id);
      if (fallo) throw new Error(fallo.message);
    },
  };
}
