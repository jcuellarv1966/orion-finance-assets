import { describe, expect, it } from "vitest";
import { datosComprobanteSunat, retencionPdt0617, validarSolicitudEmision } from "./sunat";

describe("INT-04 · reglas SUNAT y PDT 0617", () => {
  it("calcula la retención informativa del 5%", () => {
    expect(retencionPdt0617(1150)).toBe(57.5);
    expect(retencionPdt0617("100000")).toBe(5000);
    expect(retencionPdt0617(0)).toBe(0);
  });

  it("exige aprobación del Administrador antes de emitir", () => {
    const base = {
      tipo: "factura",
      cliente_id: "CLI-1",
      descripcion: "Comisión de gestión",
      monto: 1000,
      fecha: "2026-11-25",
      aprobado: false,
    };
    expect(validarSolicitudEmision(base)).toMatchObject({
      ok: false,
      error: "approval_required",
    });
    const resultado = validarSolicitudEmision({ ...base, aprobado: true });
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(datosComprobanteSunat(resultado.value)).toMatchObject({
      regimen: "PDT 0617",
      aprobado: true,
    });
  });
});
