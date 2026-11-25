export type PublicEnv = {
  url: string;
  publishableKey: string;
};

/**
 * Lee la configuración pública de Supabase. La validación se ejecuta al crear
 * el cliente (en tiempo de ejecución), nunca al importar el módulo, para no
 * romper el build de Next.js cuando las variables aún no están presentes.
 */
export function readPublicEnv(
  env?: Record<string, string | undefined>,
): PublicEnv {
  // Next.js solo inlina referencias directas `process.env.NEXT_PUBLIC_*`;
  // pasar el objeto `process.env` como argumento deja el bundle del navegador
  // sin estas claves (dynamic lookups NO se inlinan).
  const source = env ?? {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
  const url = source.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. " +
        "Copia .env.example a .env.local y completa los valores.",
    );
  }

  return { url, publishableKey };
}

/** La clave de servicio jamás debe exponerse al navegador. */
export function isServerOnlyKey(key: string | undefined): boolean {
  return Boolean(key) && !key!.startsWith("NEXT_PUBLIC_");
}
