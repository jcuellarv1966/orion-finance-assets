/** Sprint 3 · UC-02: validación del formulario público de seminarios.
 *  Solo nombre, correo y consentimiento. Nunca se recogen datos patrimoniales. */

export type InscripcionValida = {
  eventId: string;
  fullName: string;
  email: string;
  consent: true;
};

export type ResultadoValidacion =
  | { ok: true; value: InscripcionValida }
  | { ok: false; error: string; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function validarInscripcion(
  input: Record<string, unknown>,
): ResultadoValidacion {
  const eventId = typeof input.eventId === "string" ? input.eventId.trim() : "";
  const fullName = typeof input.fullName === "string" ? input.fullName.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const consent = input.consent === true;

  if (!UUID.test(eventId)) {
    return {
      ok: false,
      error: "invalid_event",
      message: "El seminario seleccionado no es válido.",
    };
  }
  if (fullName.length < 2 || fullName.length > 120) {
    return {
      ok: false,
      error: "invalid_name",
      message: "Escribe tu nombre completo (entre 2 y 120 caracteres).",
    };
  }
  if (email.length > 254 || !EMAIL.test(email)) {
    return {
      ok: false,
      error: "invalid_email",
      message: "Escribe un correo electrónico válido.",
    };
  }
  if (!consent) {
    return {
      ok: false,
      error: "consent_required",
      message: "Debes aceptar la política de privacidad para continuar.",
    };
  }

  return {
    ok: true,
    value: { eventId, fullName, email, consent: true },
  };
}
