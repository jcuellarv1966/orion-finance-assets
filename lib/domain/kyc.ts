/** Reglas puras del flujo KYC/PLAFT (UC-03/UC-04). Sin acceso a BD. */

export type ClienteOpcion = {
  id: string;
  code: string;
  legal_name: string;
  kyc_status: string | null;
};

export type ExpedienteKyc = {
  kyc_id: string;
  client_id: string;
  code: string;
  legal_name: string;
  status: string;
  dj_patrimony: number | string | null;
  gafi_checked: boolean;
  ofac_checked: boolean;
  created_at: string;
};

export type AltaKyc = {
  clientId: string;
  djPatrimonio: number;
  djDate: string;
  path: string | null;
};

export type RevisionKyc = {
  accion: "approve" | "reject";
  gafi: boolean;
  ofac: boolean;
  razon: string | null;
};

type Resultado<T> = { ok: true; value: T } | { ok: false; error: string; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validarAltaKyc(payload: unknown): Resultado<AltaKyc> {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return { ok: false, error: "invalid_payload", message: "Solicitud no válida." };
  }
  const datos = payload as Record<string, unknown>;
  const clientId = typeof datos.clientId === "string" ? datos.clientId : "";
  if (!UUID.test(clientId)) {
    return { ok: false, error: "invalid_client", message: "Selecciona un cliente válido." };
  }

  const patrimonio = Number(datos.djPatrimonio);
  if (!Number.isFinite(patrimonio) || patrimonio < 0) {
    return { ok: false, error: "invalid_patrimony", message: "DJ patrimonio no válido." };
  }

  const djDate = typeof datos.djDate === "string" ? datos.djDate : "";
  const fecha = new Date(djDate);
  if (Number.isNaN(fecha.getTime()) || fecha.getTime() > Date.now()) {
    return { ok: false, error: "invalid_date", message: "Fecha de DJ no válida." };
  }

  const path = typeof datos.path === "string" ? datos.path.trim() : "";
  if (path && (path.length > 512 || !/^[A-Za-z0-9._/-]+$/.test(path) || path.includes(".."))) {
    return { ok: false, error: "invalid_path", message: "Ruta de evidencia no válida." };
  }

  return {
    ok: true,
    value: { clientId, djPatrimonio: patrimonio, djDate, path: path || null },
  };
}

export function validarRevisionKyc(payload: unknown): Resultado<RevisionKyc> {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return { ok: false, error: "invalid_payload", message: "Solicitud no válida." };
  }
  const datos = payload as Record<string, unknown>;
  const accion = datos.accion;
  if (accion !== "approve" && accion !== "reject") {
    return { ok: false, error: "invalid_action", message: "Acción no válida." };
  }
  const razon = typeof datos.razon === "string" ? datos.razon.trim() : "";
  if (accion === "reject" && razon.length === 0) {
    return { ok: false, error: "reason_required", message: "Indica el motivo del rechazo." };
  }
  return {
    ok: true,
    value: {
      accion,
      gafi: datos.gafi === true,
      ofac: datos.ofac === true,
      razon: razon || null,
    },
  };
}

/** La DJ debe tener como máximo 30 días para poder aprobar (UC-04). */
export function djVigente(fechaIso: string, ahora: Date = new Date()): boolean {
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) return false;
  const dias = Math.floor((ahora.getTime() - fecha.getTime()) / 86_400_000);
  return dias >= 0 && dias <= 30;
}

/** Regla de negocio: los pagarés exigen patrimonio >= S/ 500,000. */
export function patrimonioSuficientePagare(valor: number | string | null | undefined): boolean {
  return Number(valor ?? 0) >= 500_000;
}

export function etiquetaEstadoKyc(status: string | null | undefined): {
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
