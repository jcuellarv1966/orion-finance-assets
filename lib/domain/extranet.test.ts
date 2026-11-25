import { describe, expect, it } from "vitest";
import {
  distribuirPorInstrumento,
  etiquetaPeriodo,
  formatearParticipacion,
  puedeDescargar,
  type PosicionCliente,
} from "./extranet";

const posiciones: PosicionCliente[] = [
  { instrument: "ACCION-A", market_value: 60000 },
  { instrument: "BONO-B", market_value: 30000 },
  { instrument: "ACCION-A", market_value: 10000 },
];

describe("S7 · extranet del cliente", () => {
  it("distribuye por instrumento y calcula participaciones", () => {
    const resultado = distribuirPorInstrumento(posiciones);
    expect(resultado).toHaveLength(2);
    expect(resultado[0]).toMatchObject({ instrument: "ACCION-A", valor: 70000 });
    expect(resultado[0].porcentaje).toBeCloseTo(0.7, 3);
  });

  it("devuelve vacío cuando no hay posiciones", () => {
    expect(distribuirPorInstrumento([])).toEqual([]);
    expect(formatearParticipacion(0)).toContain("0.0");
  });

  it("formatea el periodo en es-PE", () => {
    expect(etiquetaPeriodo("2026-11-01")).toContain("2026");
    expect(etiquetaPeriodo("no-fecha")).toBe("no-fecha");
  });

  it("solo permite descargar cierres aprobados", () => {
    expect(puedeDescargar("approved")).toBe(true);
    expect(puedeDescargar("pending")).toBe(false);
    expect(puedeDescargar(null)).toBe(false);
  });
});
