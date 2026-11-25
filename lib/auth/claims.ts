import { createClient } from "@/lib/supabase/server";

export type VerifiedClaims = {
  sub: string;
  /** Rol de negocio (app_metadata.role o custom claim app_role), NO el rol DB. */
  role: string | null;
  /** Nivel de asegurance del JWT: aal1 o aal2. */
  aal: string | null;
  email: string | null;
  clientId: string | null;
};

type RawClaims = Record<string, unknown>;

/**
 * Verifica el JWT con getClaims() (nunca getSession()) y resuelve el rol de
 * negocio. El claim `role` del JWT es el rol de base de datos (`authenticated`)
 * y no debe usarse para RBAC: ORIÓN inyecta `app_role` y `client_id` mediante
 * el custom access token hook (ver supabase/hooks/custom_access_token.sql).
 * Si el hook aún no está activo, se consulta app_metadata vía getUser().
 */
export async function getVerifiedClaims(): Promise<VerifiedClaims | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) return null;

  const claims = data.claims as RawClaims;
  const customRole = typeof claims.app_role === "string" ? claims.app_role : null;
  const clientId = typeof claims.client_id === "string" ? claims.client_id : null;
  let role = customRole;
  let email = typeof claims.email === "string" ? claims.email : null;

  if (!role) {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) return null;
    const metadata = (userData.user.app_metadata ?? {}) as RawClaims;
    role = typeof metadata.role === "string" ? metadata.role : null;
    email = email ?? userData.user.email ?? null;
  }

  return {
    sub: String(claims.sub ?? ""),
    role,
    aal: typeof claims.aal === "string" ? claims.aal : null,
    email,
    clientId,
  };
}

/** Comprobación de rol para Server Actions y Route Handlers. */
export async function requireRole(roles: readonly string[]) {
  const claims = await getVerifiedClaims();
  if (!claims?.role || !roles.includes(claims.role)) return null;
  return claims;
}

/** Estado mínimo que necesita el proxy; no consulta getUser(). */
export function estadoDesdeClaims(claims: RawClaims | null): {
  autenticado: boolean;
  aal: string | null;
} {
  if (!claims || !claims.sub) return { autenticado: false, aal: null };
  return {
    autenticado: true,
    aal: typeof claims.aal === "string" ? claims.aal : null,
  };
}
