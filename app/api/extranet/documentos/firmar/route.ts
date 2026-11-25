import { NextResponse } from "next/server";
import { getVerifiedClaims } from "@/lib/auth/claims";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};

type ResultadoFirma = {
  ok: boolean;
  id?: string;
  error?: string;
};

/** UC-08: Firma digital de mandato desde la extranet del cliente. */
export async function POST(request: Request) {
  const claims = await getVerifiedClaims();
  if (!claims) {
    return NextResponse.json({ ok: false, message: "Sin sesión." }, { status: 401, headers: NO_STORE });
  }
  if (claims.aal !== "aal2") {
    return NextResponse.json({ ok: false, message: "Se requiere MFA (aal2)." }, { status: 403, headers: NO_STORE });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Solicitud no válida." }, { status: 400, headers: NO_STORE });
  }

  const { mandate_id } = payload as { mandate_id?: string };
  if (!mandate_id || typeof mandate_id !== "string") {
    return NextResponse.json(
      { ok: false, error: "invalid_mandate_id", message: "ID de mandato requerido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();

  // Obtener el mandato y verificar que pertenece al cliente autenticado
  const { data: mandato, error: errorMandato } = await supabase
    .schema("app")
    .from("mandates")
    .select("id,client_id,status")
    .eq("id", mandate_id)
    .single();

  if (errorMandato || !mandato) {
    return NextResponse.json(
      { ok: false, message: "Mandato no encontrado o no tienes acceso." },
      { status: 404, headers: NO_STORE },
    );
  }

  if (mandato.client_id !== claims.sub) {
    return NextResponse.json(
      { ok: false, message: "No tienes permiso para firmar este mandato." },
      { status: 403, headers: NO_STORE },
    );
  }

  if (mandato.status === "signed") {
    return NextResponse.json(
      { ok: false, error: "already_signed", message: "El mandato ya está firmado." },
      { status: 409, headers: NO_STORE },
    );
  }

  const { data, error } = await supabase
    .schema("app")
    .from("mandates")
    .update({
      status: "signed",
      signed_at: new Date().toISOString(),
      document_url: `documentos/mandatos/${mandate_id}.pdf`,
    })
    .eq("id", mandate_id)
    .select("id")
    .single();

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo firmar el mandato." },
      { status: 502, headers: NO_STORE },
    );
  }

  void registrarEventoIntranet({
    accion: "mandate_sign",
    actor: claims.sub,
    entityId: data.id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return NextResponse.json({ ok: true, id: data.id }, { headers: NO_STORE });
}
