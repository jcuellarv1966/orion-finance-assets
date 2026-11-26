/** Réplica en memoria de las políticas RLS ya implementadas en Supabase
 *  (0002_rls_helpers.sql, 0004_auth_claims.sql, 0006_s2_rls_policies.sql,
 *  0016_s7_extranet.sql, 0017_s7_s8_rls_mandates_notifications.sql y
 *  0018_s8_support_tickets.sql). Se usa solo en pruebas: no sustituye a la BD. */

import type { AssuranceLevel } from "../../../lib/auth/mfa";
import { isInternalRole } from "../../../lib/auth/redirect";

export type Claims = {
  sub?: string | null;
  role?: string | null;
  app_role?: string | null;
  client_id?: string | null;
  client_ids?: string[] | null;
  aal?: AssuranceLevel;
};

type Fila = {
  client_id?: string | null;
  subscriber_id?: string | null;
  owner_id?: string | null;
  user_id?: string | null;
  status?: string | null;
  published_at?: string | null;
  published?: boolean | null;
};

export type CampoPropietario = "client_id" | "subscriber_id" | "owner_id" | "user_id";

/** private.has_good_role(): app_role (o role) en admin/compliance/operations/advisor. */
export function esInterno(claims: Claims): boolean {
  return isInternalRole(claims.app_role ?? claims.role);
}

/** private.client_ids(): claim client_id + lista client_ids del JWT verificado. */
export function idsCliente(claims: Claims): Set<string> {
  const ids = new Set<string>();
  for (const valor of claims.client_ids ?? []) {
    if (valor) ids.add(valor);
  }
  if (claims.client_id) ids.add(claims.client_id);
  return ids;
}

const publico = (fila: Fila, ahora: Date): boolean => {
  if (fila.published === true) return true;
  if (!fila.published_at) return false;
  const fecha = new Date(fila.published_at);
  return !Number.isNaN(fecha.getTime()) && fecha.getTime() <= ahora.getTime();
};

/**
 * Filas visibles para el sujeto de la petición. Por defecto aplica la regla
 * `client_id in (select private.client_ids())` con excepción para roles internos.
 */
export function filtrarPorRls<T extends Fila>(
  filas: readonly T[],
  claims: Claims,
  opciones: {
    campo?: CampoPropietario;
    soloAprobados?: boolean;
    soloPublicados?: boolean;
    ahora?: Date;
  } = {},
): T[] {
  const ahora = opciones.ahora ?? new Date();
  if (opciones.soloPublicados) {
    return filas.filter((fila) => publico(fila, ahora));
  }
  const ids = idsCliente(claims);
  const campo = opciones.campo ?? "client_id";
  return filas.filter((fila) => {
    // account_statements_internal_all: los roles internos gestionan todos los cierres.
    if (esInterno(claims)) return true;
    if (opciones.soloAprobados && fila.status !== "approved") return false;
    if (campo === "user_id") return Boolean(claims.sub && fila.user_id === claims.sub);
    const valor = fila[campo];
    return typeof valor === "string" && ids.has(valor);
  });
}

/** app.kyc_records / app.mandates: with check exige rol interno. */
export function puedeEscribirInterno(claims: Claims): boolean {
  return esInterno(claims);
}

/** audit.audit_log_read_internal: solo roles internos. */
export function puedeLeerAuditoria(claims: Claims): boolean {
  return esInterno(claims);
}

/** app.account_statements: el cliente solo lee cierres aprobados propios. */
export function cierresVisibles<T extends Fila>(
  filas: readonly T[],
  claims: Claims,
): T[] {
  return filtrarPorRls(filas, claims, { soloAprobados: true });
}
