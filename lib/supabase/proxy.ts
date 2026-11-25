import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { readPublicEnv } from "@/lib/env";
import { estadoDesdeClaims } from "@/lib/auth/claims";
import { rutaDeGuardia } from "@/lib/auth/guards";

const CACHE_HEADERS = ["cache-control", "expires", "pragma"] as const;

type CookieHeaders = Headers | Record<string, string>;

function propagateCacheHeaders(target: Headers, source?: CookieHeaders) {
  if (!source) return;
  if (typeof (source as Headers).forEach === "function") {
    (source as Headers).forEach((value, key) => {
      if ((CACHE_HEADERS as readonly string[]).includes(key.toLowerCase())) {
        target.set(key, value);
      }
    });
    return;
  }
  for (const [key, value] of Object.entries(source as Record<string, string>)) {
    if ((CACHE_HEADERS as readonly string[]).includes(key.toLowerCase())) {
      target.set(key, value);
    }
  }
}

/**
 * Renueva la sesión y aplica las guardas de UC-01. La identidad se verifica con
 * getClaims(); getSession() NO valida la firma y no se usa para autorizar.
 * Las cookies renovadas se copian al request y a la respuesta (incluidas las
 * redirecciones) para no perder el token al navegar entre rutas.
 */
export async function updateSession(request: NextRequest) {
  const { url, publishableKey } = readPublicEnv();
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
        propagateCacheHeaders(supabaseResponse.headers, headers as CookieHeaders);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const estado = estadoDesdeClaims(
    data?.claims as unknown as Record<string, unknown> | null,
  );

  const destino = rutaDeGuardia({
    pathname: request.nextUrl.pathname,
    next: request.nextUrl.searchParams.get("next"),
    autenticado: estado.autenticado,
    aal: estado.aal,
  });

  if (destino) {
    const redirectUrl = new URL(destino, request.url);
    const redirect = NextResponse.redirect(redirectUrl, 303);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie);
    });
    propagateCacheHeaders(redirect.headers, supabaseResponse.headers);
    redirect.headers.set("Cache-Control", "private, no-store, max-age=0");
    redirect.headers.set("Pragma", "no-cache");
    return redirect;
  }

  supabaseResponse.headers.set("Cache-Control", "private, no-store, max-age=0");
  supabaseResponse.headers.set("Pragma", "no-cache");
  return supabaseResponse;
}
