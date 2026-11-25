/** Reglas de presentación de la intranet (WF-13/WF-14). Sin acceso a BD:
 *  recibe filas ya autorizadas por RLS y solo las formatea y agrega. */

export type FilaResumen = {
  client_id: string;
  code: string;
  legal_name: string;
  kyc_status: string | null;
  aum: number | string | null;
  twr: number | string | null;
};

export type FilaKycPendiente = {
  kyc_id: string;
  code: string;
  legal_name: string;
  status: string;
  dj_patrimony: number | string | null;
  created_at: string;
};

export type FilaConciliacion = {
  client_id: string;
  pms: number | string | null;
  sab: number | string | null;
  difference: number | string | null;
  captured_on: string;
};

const moneda = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
  minimumFractionDigits: 2,
});

const porcentaje = new Intl.NumberFormat("es-PE", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function numero(valor: number | string | null | undefined): number {
  const resultado = Number(valor ?? 0);
  return Number.isFinite(resultado) ? resultado : 0;
}

export function formatearMoneda(valor: number | string | null | undefined): string {
  return moneda.format(numero(valor));
}

export function formatearPorcentaje(valor: number | string | null | undefined): string {
  return porcentaje.format(numero(valor));
}

export function resumenCartera(filas: readonly FilaResumen[]) {
  const aum = filas.reduce((total, fila) => total + numero(fila.aum), 0);
  const twr = filas.length
    ? filas.reduce((total, fila) => total + numero(fila.twr), 0) / filas.length
    : 0;
  return { clientes: filas.length, aum, twr };
}

/** Etiqueta visual de los estados KYC. Nunca expone datos patrimoniales. */
export function etiquetaKyc(status: string | null | undefined): {
  texto: string;
  clase: string;
} {
  switch (status) {
    case "approved":
      return { texto: "Aprobado", clase: "bg-emerald-50 text-emerald-700" };
    case "in_review":
      return { texto: "En revisión", clase: "bg-amber-50 text-amber-700" };
    case "rejected":
      return { texto: "Rechazado", clase: "bg-red-50 text-red-700" };
    default:
      return { texto: "Pendiente", clase: "bg-slate-100 text-ink-muted" };
  }
}

/** Días transcurridos desde una fecha ISO; fechas futuras cuentan como 0. */
export function diasDesde(iso: string, ahora: Date = new Date()): number {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return 0;
  const milisegundos = ahora.getTime() - fecha.getTime();
  return Math.max(0, Math.floor(milisegundos / 86_400_000));
}

/** Tolerancia de S/ 1 en la conciliación diaria (antes de las 08:00). */
export function esDiferenciaCritica(
  difference: number | string | null | undefined,
  umbral = 1,
): boolean {
  return Math.abs(numero(difference)) > umbral;
}

/** P-01 a P-04 · matriz RACI publicada en la intranet. */
export const RACI = [
  {
    proceso: "P-01 · Recepción documental",
    responsable: "Operaciones",
    aprobador: "Cumplimiento",
    consultado: "Advisor",
    informado: "Cliente",
  },
  {
    proceso: "P-02 · Verificación KYC/PLAFT",
    responsable: "Cumplimiento",
    aprobador: "Cumplimiento",
    consultado: "Legal",
    informado: "Dirección",
  },
  {
    proceso: "P-03 · Control de versiones",
    responsable: "Operaciones",
    aprobador: "Cumplimiento",
    consultado: "Advisor",
    informado: "Auditoría",
  },
  {
    proceso: "P-04 · Publicación y retención",
    responsable: "Cumplimiento",
    aprobador: "Dirección",
    consultado: "Legal",
    informado: "Operaciones",
  },
] as const;

/** Inventario operativo de los objetos habilitados en S4. */
export const INVENTARIO = [
  { objeto: "app.profiles", proposito: "Perfiles del personal", acceso: "Propio o roles internos" },
  { objeto: "app.documents", proposito: "Gestor documental versionado", acceso: "Propietario o roles internos" },
  { objeto: "app.orders", proposito: "Órdenes de inversión", acceso: "Roles internos o cliente autorizado" },
  { objeto: "app.positions", proposito: "Posiciones consolidadas", acceso: "Roles internos o cliente autorizado" },
  { objeto: "audit.audit_log", proposito: "Traza inmutable", acceso: "Solo roles internos" },
] as const;
