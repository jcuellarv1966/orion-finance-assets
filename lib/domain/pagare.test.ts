import { describe, expect, it } from "vitest";
import { calcularPagare, managementFee } from "./pagare";

describe("calcularPagare — RN-04 y PDT 0617", () => {
  it("calcula interés, retención del 5% y total al vencimiento", () => {
    expect(calcularPagare({ principal: 10000, tea: 0.115 })).toEqual({
      interesBruto: 1150,
      retencionIr: 57.5,
      totalAPagar: 11092.5,
    });
  });

  it("respeta una tasa de retención explícita", () => {
    const result = calcularPagare({ principal: 1000, tea: 0.1, tasaRetencion: 0 });
    expect(result).toEqual({ interesBruto: 100, retencionIr: 0, totalAPagar: 1100 });
  });

  it("redondea a dos decimales", () => {
    expect(calcularPagare({ principal: 333.33, tea: 0.115 }).interesBruto).toBe(38.33);
  });

  it("rechaza entradas inválidas", () => {
    expect(() => calcularPagare({ principal: 0, tea: 0.115 })).toThrow(RangeError);
    expect(() => calcularPagare({ principal: 100, tea: -1 })).toThrow(RangeError);
    expect(() => calcularPagare({ principal: 100, tea: 0.1, tasaRetencion: 2 })).toThrow(
      RangeError,
    );
  });
});

describe("managementFee — RN-01", () => {
  it("aplica 1.50% anual sobre saldo diario promedio", () => {
    expect(managementFee(1_000_000, 30)).toBe(1232.88);
  });

  it("rechaza periodos inválidos", () => {
    expect(() => managementFee(100, 0)).toThrow(RangeError);
    expect(() => managementFee(-1, 30)).toThrow(RangeError);
  });
});
