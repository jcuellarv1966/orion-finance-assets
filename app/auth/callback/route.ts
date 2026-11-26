import { NextResponse, type NextRequest } from "next/server";
import { createRedirectClient } from "@/lib/supabase/callback";
import { destinoPorRol, safeNextPath } from "@/lib/auth/redirect";
import { registrarEventoAuth } from "@/lib/auth/audit";
import { urlPublica } from "@/lib/url";

export const dynamic = "force-dynamic";

function irA(request: NextRequest, ruta: string): NextResponse {
  return NextResponse.redirect(urlPublica(request, ruta), 303);
}

/** UC-01 · intercambia el código PKCE por una sesión y enruta según app_metadata. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");
  const next = safeNextPath(url.searchParams.get("next"), "");

  if (error || !code) return irA(request, "/login?error=codigo_invalido");

  const { supabase, withCookies } = createRedirectClient(request);
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return withCookies(irA(request, "/login?error=codigo_invalido"));
  }

  // La identidad se valida con getClaims(); getSession() no verifica la firma.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims as unknown as Record<string, unknown> | null;
  const claimRole = typeof claims?.app_role === "string" ? claims.app_role : null;
  let role = claimRole;

  if (!role) {
    const { data: userData } = await supabase.auth.getUser();
    const metadata = (userData?.user?.app_metadata ?? {}) as Record<string, unknown>;
    role = typeof metadata.role === "string" ? metadata.role : null;
  }

  if (!role) {
    return withCookies(irA(request, "/login?error=no_aprovisionado"));
  }

  const destino = next || destinoPorRol(role);
  void registrarEventoAuth({
    accion: "login",
    actor: claims?.sub ? String(claims.sub) : null,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return withCookies(irA(request, destino));
}
