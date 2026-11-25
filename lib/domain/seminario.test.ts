import { describe, expect, it } from "vitest";
import { validarInscripcion } from "./seminario";

const EVENTO = "20000000-0000-4000-8000-000000000001";

describe("validarInscripcion — UC-02", () => {
  it("normaliza nombre y correo y exige consentimiento", () => {
    expect(
      validarInscripcion({
        eventId: EVENTO,
        fullName: "  Ana Pérez  ",
        email: "  ANA@Example.COM ",
        consent: true,
      }),
    ).toEqual({
      ok: true,
      value: {
        eventId: EVENTO,
        fullName: "Ana Pérez",
        email: "ana@example.com",
        consent: true,
      },
    });
  });

  it("bloquea el envío sin consentimiento explícito", () => {
    const resultado = validarInscripcion({
      eventId: EVENTO,
      fullName: "Ana Pérez",
      email: "ana@example.com",
      consent: false,
    });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error).toBe("consent_required");
  });

  it("rechaza correos mal formados", () => {
    const resultado = validarInscripcion({
      eventId: EVENTO,
      fullName: "Ana Pérez",
      email: "correo-sin-dominio",
      consent: true,
    });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error).toBe("invalid_email");
  });

  it("rechaza nombres fuera de rango y eventos inválidos", () => {
    expect(
      validarInscripcion({ eventId: EVENTO, fullName: "A", email: "a@b.com", consent: true }),
    ).toMatchObject({ ok: false, error: "invalid_name" });
    expect(
      validarInscripcion({ eventId: "no-uuid", fullName: "Ana Pérez", email: "a@b.com", consent: true }),
    ).toMatchObject({ ok: false, error: "invalid_event" });
  });

  it("nunca acepta datos patrimoniales como entrada", () => {
    const resultado = validarInscripcion({
      eventId: EVENTO,
      fullName: "Ana Pérez",
      email: "ana@example.com",
      consent: true,
      patrimonio: 250000,
    });
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.value).not.toHaveProperty("patrimonio");
  });
});
