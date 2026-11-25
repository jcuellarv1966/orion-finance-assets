import { describe, expect, it } from "vitest";
import {
  djVigente,
  etiquetaEstadoKyc,
  patrimonioSuficientePagare,
  validarAltaKyc,
  validarRevisionKyc,
} from "./kyc";

const CLIENTE = "30000000-0000-4000-8000-000000000001";

describe("S5 · KYC y cumplimiento", () => {
  it("valida el alta de un expediente", () => {
    expect(
      validarAltaKyc({
        clientId: CLIENTE,
        djPatrimonio: 600000,
        djDate: "2026-11-20",
        path: "kyc/cliente/dj.pdf",
      }),
    ).toEqual({
      ok: true,
      value: {
        clientId: CLIENTE,
        djPatrimonio: 600000,
        djDate: "2026-11-20",
        path: "kyc/cliente/dj.pdf",
      },
    });
    expect(validarAltaKyc({ clientId: "no-uuid", djPatrimonio: 1, djDate: "2026-11-20" })).toMatchObject({ ok: false, error: "invalid_client" });
  });

  it("rechaza patrimonio negativo y rutas con traversal", () => {
    expect(validarAltaKyc({ clientId: CLIENTE, djPatrimonio: -1, djDate: "2026-11-20" })).toMatchObject({ ok: false, error: "invalid_patrimony" });
    expect(validarAltaKyc({ clientId: CLIENTE, djPatrimonio: 1, djDate: "2026-11-20", path: "../secreto.pdf" })).toMatchObject({ ok: false, error: "invalid_path" });
  });

  it("valida la revisión y exige motivo en el rechazo", () => {
    expect(validarRevisionKyc({ accion: "approve", gafi: true, ofac: true })).toMatchObject({ ok: true, value: { accion: "approve" } });
    expect(validarRevisionKyc({ accion: "reject", razon: "" })).toMatchObject({ ok: false, error: "reason_required" });
    expect(validarRevisionKyc({ accion: "otro" })).toMatchObject({ ok: false, error: "invalid_action" });
  });

  it("controla la vigencia de la DJ a 30 días", () => {
    const ahora = new Date("2026-11-24T12:00:00.000Z");
    expect(djVigente("2026-11-01", ahora)).toBe(true);
    expect(djVigente("2026-10-01", ahora)).toBe(false);
    expect(djVigente("2026-12-01", ahora)).toBe(false);
    expect(djVigente("no-fecha", ahora)).toBe(false);
  });

  it("aplica la regla patrimonial de pagarés y etiqueta estados", () => {
    expect(patrimonioSuficientePagare(500000)).toBe(true);
    expect(patrimonioSuficientePagare("499999.99")).toBe(false);
    expect(etiquetaEstadoKyc("approved").texto).toBe("Aprobado");
    expect(etiquetaEstadoKyc(null).texto).toBe("Pendiente");
  });
});
