import { NextResponse } from "next/server";
import { validarInscripcion } from "@/lib/domain/seminario";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0" };

type ResultadoRpc = {
  ok: boolean;
  error?: string;
  status?: "confirmed" | "waitlist";
  message?: string;
};

/** UC-02: inscripción pública. La escritura la hace la función
 *  content.register_for_event (SECURITY DEFINER), nunca la tabla directamente. */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Solicitud no válida." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return NextResponse.json(
      { ok: false, message: "Solicitud no válida." },
      { status: 400, headers: NO_STORE },
    );
  }

  const validacion = validarInscripcion(payload as Record<string, unknown>);
  if (!validacion.ok) {
    return NextResponse.json(
      { ok: false, error: validacion.error, message: validacion.message },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.schema("content").rpc("register_for_event", {
    p_event_id: validacion.value.eventId,
    p_full_name: validacion.value.fullName,
    p_email: validacion.value.email,
    p_consent: validacion.value.consent,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo registrar la inscripción. Intenta nuevamente." },
      { status: 502, headers: NO_STORE },
    );
  }

  const resultado = data as ResultadoRpc | null;
  if (!resultado?.ok) {
    const conflicto =
      resultado?.error === "already_registered" || resultado?.error === "event_not_open";
    return NextResponse.json(
      {
        ok: false,
        error: resultado?.error ?? "unknown",
        message: conflicto
          ? "Ya existe una inscripción para este correo o el evento ya no está abierto."
          : "No se pudo completar la inscripción.",
      },
      { status: conflicto ? 409 : 400, headers: NO_STORE },
    );
  }

  return NextResponse.json(
    { ok: true, status: resultado.status, message: resultado.message },
    { headers: NO_STORE },
  );
}
