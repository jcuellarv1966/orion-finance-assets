import { describe, expect, it } from "vitest";
import { generarPdfEstadoDeCuenta } from "./pdf";

describe("S7 · estado de cuenta PDF", () => {
  it("genera un PDF válido con marca de agua", () => {
    const pdf = generarPdfEstadoDeCuenta({
      cliente: "Cliente Uno",
      periodo: "noviembre de 2026",
      aum: "S/ 100,000.00",
      twr: "12.34%",
      instrumentos: 3,
      emitido: "25/11/2026",
    });
    expect(pdf.subarray(0, 8).toString("latin1")).toBe("%PDF-1.4");
    const texto = pdf.toString("latin1");
    expect(texto).toContain("MARCA DE AGUA");
    expect(texto).toContain("Cliente Uno");
    expect(texto).toContain("%%EOF");
    expect(texto).toContain("/Type /Page");
  });
});
