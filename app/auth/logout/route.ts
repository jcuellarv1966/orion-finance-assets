import { NextResponse, type NextRequest } from "next/server";
import { createRedirectClient } from "@/lib/supabase/callback";
import { registrarEventoAuth } from "@/lib/auth/audit";
import { urlPublica } from "@/lib/url";

export const dynamic = "force-dynamic";

/** Cierre de sesión: revoca tokens en el servidor y limpia las cookies. */
export async function GET(request: NextRequest) {
  const { supabase, withCookies } = createRedirectClient(request);

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims as unknown as Record<string, unknown> | null;
  await supabase.auth.signOut();

  void registrarEventoAuth({
    accion: "logout",
    actor: claims?.sub ? String(claims.sub) : null,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return withCookies(
    NextResponse.redirect(urlPublica(request, "/login?logout=1"), 303),
  );
}
