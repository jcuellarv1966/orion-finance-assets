/** INT-04 · Reglas puras de facturación y PDT 0617 (S9). Sin red ni BD. */

export type TipoComprobante = "factura" | "boleta";

export type SolicitudEmision = {
  tipo: TipoComprobante;
  cliente_id: string;
  descripcion: string;
  monto: number;
  fecha: string;
  aprobado: boolean;
};

type Resultado<T> = { ok: true; value: T } | { ok: false; error: string; message: string };

export function validarSolicitudEmision(payload: unknown): Resultado<SolicitudEmision> {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return { ok: false, error: "invalid_payload", message: "Solicitud no válida." };
  }
  const datos = payload as Record<string, unknown>;
  const tipo = datos.tipo;
  if (tipo !== "factura" && tipo !== "boleta") {
    return { ok: false, error: "invalid_tipo", message: "Tipo de comprobante no válido." };
  }
  const clienteId = typeof datos.cliente_id === "string" ? datos.cliente_id.trim() : "";
  if (!clienteId) {
    return { ok: false, error: "invalid_client", message: "Cliente requerido." };
  }
  const descripcion = typeof datos.descripcion === "string" ? datos.descripcion.trim() : "";
  if (descripcion.length < 3 || descripcion.length > 200) {
    return { ok: false, error: "invalid_description", message: "Descripción requerida." };
  }
  const monto = Number(datos.monto);
  if (!Number.isFinite(monto) || monto <= 0) {
    return { ok: false, error: "invalid_amount", message: "Monto no válido." };
  }
  const fecha = typeof datos.fecha === "string" ? datos.fecha : "";
  if (Number.isNaN(new Date(fecha).getTime())) {
    return { ok: false, error: "invalid_date", message: "Fecha no válida." };
  }
  if (datos.aprobado !== true) {
    return { ok: false, error: "approval_required", message: "Requiere aprobación del Administrador." };
  }
  return {
    ok: true,
    value: { tipo, cliente_id: clienteId, descripcion, monto, fecha, aprobado: true },
  };
}

/** Retención informativa del 5% sobre el interés bruto (PDT 0617). */
export function retencionPdt0617(interesBruto: number | string): number {
  const bruto = Number(interesBruto);
  if (!Number.isFinite(bruto) || bruto <= 0) return 0;
  return Math.round(bruto * 0.05 * 100) / 100;
}

export function datosComprobanteSunat(solicitud: SolicitudEmision): Record<string, unknown> {
  return {
    tipo: solicitud.tipo,
    cliente_id: solicitud.cliente_id,
    descripcion: solicitud.descripcion,
    monto: solicitud.monto,
    fecha: solicitud.fecha,
    aprobado: true,
    regimen: "PDT 0617",
  };
}
