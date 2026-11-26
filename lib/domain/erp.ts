/** INT-03 · Reglas puras del conector ERP (S9). Sin red ni base de datos. */

export const FLUJOS_ERP = [
  "cliente.maestro",
  "comision.devengada",
  "asiento.contable",
  "activo.depreciacion",
  "pagare.operacion",
] as const;

export type FlujoErp = (typeof FLUJOS_ERP)[number];

export type SolicitudErp = {
  flujo: FlujoErp;
  entity_id: string;
  datos: Record<string, unknown>;
};

type Resultado<T> = { ok: true; value: T } | { ok: false; error: string; message: string };

export function validarSolicitudErp(payload: unknown): Resultado<SolicitudErp> {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return { ok: false, error: "invalid_payload", message: "Solicitud no válida." };
  }
  const datos = payload as Record<string, unknown>;
  const flujo = datos.flujo;
  if (typeof flujo !== "string" || !FLUJOS_ERP.includes(flujo as FlujoErp)) {
    return { ok: false, error: "invalid_flow", message: "Flujo ERP no válido." };
  }
  const entityId = typeof datos.entity_id === "string" ? datos.entity_id.trim() : "";
  if (!entityId || entityId.length > 120) {
    return { ok: false, error: "invalid_entity", message: "Identificador de entidad requerido." };
  }
  const campos = datos.datos;
  if (typeof campos !== "object" || campos === null || Array.isArray(campos)) {
    return { ok: false, error: "invalid_data", message: "Datos del evento requeridos." };
  }
  return {
    ok: true,
    value: {
      flujo: flujo as FlujoErp,
      entity_id: entityId,
      datos: campos as Record<string, unknown>,
    },
  };
}

/** Proyección de los Flujos del plan de integraciones al sobre de evento. */
export function datosEventoErp(solicitud: SolicitudErp): Record<string, unknown> {
  return {
    flujo: solicitud.flujo,
    entity_id: solicitud.entity_id,
    ...solicitud.datos,
  };
}
