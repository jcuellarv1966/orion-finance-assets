/** Reglas puras de la extranet del cliente (UC-05/UC-06). */

export type PosicionCliente = {
  instrument: string;
  market_value: number | string;
  captured_at?: string;
};

export type InstrumentoDistribuido = {
  instrument: string;
  valor: number;
  porcentaje: number;
};

export function distribuirPorInstrumento(
  filas: readonly PosicionCliente[],
): InstrumentoDistribuido[] {
  const total = filas.reduce((suma, fila) => suma + Number(fila.market_value ?? 0), 0);
  const agrupados = new Map<string, number>();

  for (const fila of filas) {
    const valor = Number(fila.market_value ?? 0);
    agrupados.set(fila.instrument, (agrupados.get(fila.instrument) ?? 0) + valor);
  }

  return [...agrupados.entries()]
    .map(([instrument, valor]) => ({
      instrument,
      valor,
      porcentaje: total > 0 ? valor / total : 0,
    }))
    .sort((a, b) => b.valor - a.valor);
}

const porcentaje = new Intl.NumberFormat("es-PE", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatearParticipacion(valor: number): string {
  return porcentaje.format(Number.isFinite(valor) ? valor : 0);
}

export function etiquetaPeriodo(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric" }).format(fecha);
}

/** Solo se muestra el botón de descarga cuando el cierre está aprobado. */
export function puedeDescargar(status: string | null | undefined): boolean {
  return status === "approved";
}
