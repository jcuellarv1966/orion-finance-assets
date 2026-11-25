import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { readPublicEnv } from "@/lib/env";

/**
 * Cliente de servidor con service_role. Solo para tareas administrativas
 * (integraciones, tareas programadas). Nunca importar desde un Client Component.
 */
export function createAdminClient() {
  const { url } = readPublicEnv();
  // Este stack Supabase autoalojado autentica PostgREST/Storage con el JWT de
  // servicio legado (`SERVICE_ROLE_KEY`); la clave `sb_secret_*` devuelve 401.
  const serviceKey =
    process.env.SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY no configurada. La clave de servicio solo existe en el VPS.",
    );
  }

  return createSupabaseClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
