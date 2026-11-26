import type { NextRequest } from "next/server";

/**
 * OrigEN de confianza para redirecciones en Route Handlers.
 *
 * Detrás de Traefik/Dokploy, `request.url` puede quedar construido como
 * `http(s)://localhost:3000` aunque el host público sea otro. Por eso se prefiere
 * `NEXT_PUBLIC_APP_URL` y, en su defecto, el header `x-forwarded-host`.
 */
export function origenPublico(request: NextRequest): string {
  // No usar NEXT_PUBLIC_*: Next lo inlina en el build desde .env.local y
  // "congela" 127.0.0.1:3000 en la imagen de producción.
  const configurado = process.env.APP_BASE_URL;
  if (configurado) return new URL(configurado).origin;

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host && !host.startsWith("localhost")) {
    const protocolo = request.headers.get("x-forwarded-proto") ?? "https";
    return `${protocolo}://${host}`;
  }

  return new URL(request.url).origin;
}

/** Construye una URL absoluta pública a partir de una ruta interna. */
export function urlPublica(request: NextRequest, ruta: string): URL {
  return new URL(ruta, origenPublico(request));
}
