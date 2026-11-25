export type PagareInput = {
  principal: number;
  tea: number;
  tasaRetencion?: number;
};

export type PagareResult = {
  interesBruto: number;
  retencionIr: number;
  totalAPagar: number;
};

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/**
 * Regla RN-04 del plan de trabajo: interés al vencimiento y retención PDT 0617.
 * Fórmula: bruto = principal × TEA; retención = bruto × 5%; total = principal + bruto − retención.
 */
export function calcularPagare(input: PagareInput): PagareResult {
  const { principal, tea } = input;
  const tasaRetencion = input.tasaRetencion ?? 0.05;

  if (!Number.isFinite(principal) || principal <= 0) {
    throw new RangeError("El principal debe ser un número positivo");
  }
  if (!Number.isFinite(tea) || tea < 0) {
    throw new RangeError("La TEA debe ser un número no negativo");
  }
  if (!Number.isFinite(tasaRetencion) || tasaRetencion < 0 || tasaRetencion > 1) {
    throw new RangeError("La tasa de retención debe estar entre 0 y 1");
  }

  const interesBruto = principal * tea;
  const retencionIr = interesBruto * tasaRetencion;
  return {
    interesBruto: round2(interesBruto),
    retencionIr: round2(retencionIr),
    totalAPagar: round2(principal + interesBruto - retencionIr),
  };
}

/** Management Fee mensual sobre saldo diario promedio (RN-01). */
export function managementFee(aum: number, dias: number, diasAnio = 365): number {
  if (!Number.isFinite(aum) || aum < 0) throw new RangeError("AUM inválido");
  if (!Number.isFinite(dias) || dias <= 0) throw new RangeError("Días inválidos");
  return round2((aum * 0.015 * dias) / diasAnio);
}
