import { NextResponse } from "next/server";
import { getVerifiedClaims } from "@/lib/auth/claims";
import { validarCrearTicket } from "@/lib/domain/soporte";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};

type ResultadoCrearTicket = {
  ok: boolean;
  id?: string;
  error?: string;
};

/** UC-11: Crear ticket de soporte desde la extranet del cliente. */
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

  const payloadObj =
    typeof payload === "object" && payload !== null ? payload : {};
  const resultado = validarCrearTicket({
    client_id: claims.sub,
    ...payloadObj,
  });
  if (!resultado.ok) {
    return NextResponse.json(
      { ok: false, error: resultado.error, message: resultado.message },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("support_tickets")
    .insert({
      client_id: resultado.ticket.client_id,
      subject: resultado.ticket.subject,
      description: resultado.ticket.description,
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo crear el ticket." },
      { status: 502, headers: NO_STORE },
    );
  }

  void registrarEventoIntranet({
    accion: "support_ticket_create",
    actor: claims.sub,
    entityId: data.id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return NextResponse.json(
    { ok: true, id: data.id },
    { headers: NO_STORE },
  );
}
