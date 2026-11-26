import { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/** CSP con nonce por petición: elimina 'unsafe-inline'/'unsafe-eval' de
 *  script-src en producción. Next.js usa la cabecera x-nonce para firmar
 *  sus scripts en línea. 'unsafe-eval' solo se conserva en desarrollo (HMR). */
function cspConNonce(nonce: string) {
  const desarrollo = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "object-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${desarrollo ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https:",
  ].join("; ");
}

/** Next.js 16 usa proxy.ts. En Next.js 15 o antes, renombrar a middleware.ts
 *  y exportar `async function middleware`. El código Supabase es idéntico. */
export async function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const cabeceras = new Headers(request.headers);
  cabeceras.set("x-nonce", nonce);
  const respuesta = await updateSession(new NextRequest(request, { headers: cabeceras }));
  respuesta.headers.set("Content-Security-Policy", cspConNonce(nonce));
  return respuesta;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/health|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
