import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { readPublicEnv } from "@/lib/env";

/**
 * Cliente por petición para Server Components, Server Actions y Route Handlers.
 * Los Server Components no pueden escribir cookies: el proxy se encarga de
 * persistir el token renovado en cada respuesta.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = readPublicEnv();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Ejecutando en un Server Component: el proxy escribe la cookie.
        }
      },
    },
  });
}
