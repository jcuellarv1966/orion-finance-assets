import { describe, expect, it } from "vitest";
import {
  diasDesde,
  esDiferenciaCritica,
  etiquetaKyc,
  formatearMoneda,
  formatearPorcentaje,
  resumenCartera,
  INVENTARIO,
  RACI,
  type FilaResumen,
} from "./intranet";

const filas: FilaResumen[] = [
  {
    client_id: "1",
    code: "CLI-001",
    legal_name: "Cliente Uno",
    kyc_status: "approved",
    aum: "100000.50",
    twr: 0.1,
  },
  {
    client_id: "2",
    code: "CLI-002",
    legal_name: "Cliente Dos",
    kyc_status: "pending",
    aum: 200000,
    twr: -0.02,
  },
];

describe("S4 · panel de intranet", () => {
  it("agrega clientes, AUM y TWR medio desde vistas ya autorizadas", () => {
    expect(resumenCartera(filas)).toEqual({
      clientes: 2,
      aum: 300000.5,
      twr: 0.04,
    });
    expect(resumenCartera([])).toEqual({ clientes: 0, aum: 0, twr: 0 });
  });

  it("formatea importes y rendimientos en es-PE", () => {
    expect(formatearMoneda(1234.5)).toContain("1,234.50");
    expect(formatearMoneda(null)).toContain("0.00");
    expect(formatearPorcentaje(0.1234)).toContain("12.34");
  });

  it("etiqueta los estados KYC sin revelar datos patrimoniales", () => {
    expect(etiquetaKyc("approved").texto).toBe("Aprobado");
    expect(etiquetaKyc("in_review").texto).toBe("En revisión");
    expect(etiquetaKyc(undefined).texto).toBe("Pendiente");
  });

  it("calcula antigüedad y marca diferencias críticas de conciliación", () => {
    const ahora = new Date("2026-11-24T12:00:00.000Z");
    expect(diasDesde("2026-11-20T12:00:00.000Z", ahora)).toBe(4);
    expect(diasDesde("2026-11-25T12:00:00.000Z", ahora)).toBe(0);
    expect(diasDesde("no-fecha", ahora)).toBe(0);
    expect(esDiferenciaCritica(1)).toBe(false);
    expect(esDiferenciaCritica("1.01")).toBe(true);
  });

  it("publica la matriz RACI y el inventario de S4", () => {
    expect(RACI).toHaveLength(4);
    expect(RACI.every((fila) => fila.responsable.length > 0)).toBe(true);
    expect(INVENTARIO.map((fila) => fila.objeto)).toContain("app.documents");
  });
});
