import { createServerClient } from "@supabase/ssr";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { readPublicEnv } from "@/lib/env";

type CookieToSet = {
  name: string;
  value: string;
  options?: Record<string, unknown>;
};

/**
 * Cliente para Route Handlers que terminan en una redirección (callback OAuth,
 * logout). A diferencia de `createClient()`, captured las cookies para copiarlas
 * explícitamente en la respuesta redirect.
 */
export function createRedirectClient(request: NextRequest) {
  const { url, publishableKey } = readPublicEnv();
  let cookiesToSet: CookieToSet[] = [];

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(list) {
        cookiesToSet = list as CookieToSet[];
        for (const { name, value } of list) {
          request.cookies.set(name, value);
        }
      },
    },
  });

  function withCookies(response: NextResponse): NextResponse {
    for (const { name, value, options } of cookiesToSet) {
      response.cookies.set(name, value, options ?? {});
    }
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Pragma", "no-cache");
    return response;
  }

  return { supabase, withCookies };
}
