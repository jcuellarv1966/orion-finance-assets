import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verificarFirmaCrm } from "@/lib/integrations/crm";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0" };

/** INT-02 · entrada bidireccional: webhook firmado del CRM institucional. */
export async function POST(request: Request) {
  const secreto = process.env.CRM_WEBHOOK_SECRET?.trim();
  const cuerpo = await request.text();
  const firma = request.headers.get("x-orion-signature");

  if (!verificarFirmaCrm(cuerpo, firma, secreto)) {
    return NextResponse.json(
      { ok: false, message: "Firma no válida." },
      { status: 401, headers: NO_STORE },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(cuerpo);
  } catch {
    return NextResponse.json(
      { ok: false, message: "Cuerpo no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const evento = request.headers.get("x-crm-event") ?? "crm.update";
  const supabase = createAdminClient();
  const { error } = await supabase
    .schema("app")
    .from("crm_webhook_events")
    .insert({ event_type: evento.slice(0, 80), payload });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo registrar el evento." },
      { status: 502, headers: NO_STORE },
    );
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
