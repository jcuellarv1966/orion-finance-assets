/** Parser y reglas del extracto SAB (UC-09). Puro, sin acceso a BD ni a red. */

export type FilaSab = {
  client_code: string;
  instrument: string;
  market_value: number;
  quantity: number | null;
  captured_at: string;
};

export type ResultadoCsv =
  | { ok: true; filas: FilaSab[] }
  | { ok: false; error: string; message: string };

const CABECERA = ["client_code", "instrument", "market_value", "captured_at"];
const MAX_FILAS = 5000;

function valor(campos: string[], indice: number | undefined): string {
  if (indice === undefined) return "";
  return (campos[indice] ?? "").trim().replace(/^"|"$/g, "");
}

export function parsearCsvSab(texto: string): ResultadoCsv {
  const lineas = texto
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((linea) => linea.trim())
    .filter(Boolean);

  if (lineas.length < 2) {
    return { ok: false, error: "empty_csv", message: "El archivo está vacío." };
  }

  const nombres = lineas[0].split(",").map((nombre) => nombre.trim().toLowerCase());
  if (!CABECERA.every((nombre) => nombres.includes(nombre))) {
    return {
      ok: false,
      error: "invalid_header",
      message: "Cabecera requerida: client_code,instrument,market_value,captured_at[,quantity].",
    };
  }

  const indices: Record<string, number | undefined> = {};
  for (const nombre of nombres) indices[nombre] = nombres.indexOf(nombre);

  const filas: FilaSab[] = [];
  for (const linea of lineas.slice(1)) {
    const campos = linea.split(",").map((campo) => campo.trim());
    const clientCode = valor(campos, indices.client_code).toUpperCase();
    const instrument = valor(campos, indices.instrument);
    const marketValue = Number(valor(campos, indices.market_value));
    const capturedAt = valor(campos, indices.captured_at);
    const fecha = new Date(capturedAt);
    const cantidadTexto = valor(campos, indices.quantity);
    const quantity = cantidadTexto === "" ? null : Number(cantidadTexto);

    if (
      !clientCode ||
      !instrument ||
      !Number.isFinite(marketValue) ||
      marketValue < 0 ||
      Number.isNaN(fecha.getTime()) ||
      (quantity !== null && !Number.isFinite(quantity))
    ) {
      continue;
    }

    filas.push({
      client_code: clientCode,
      instrument,
      market_value: marketValue,
      quantity,
      captured_at: fecha.toISOString(),
    });
  }

  if (filas.length === 0) {
    return { ok: false, error: "no_valid_rows", message: "No hay filas válidas en el archivo." };
  }
  if (filas.length > MAX_FILAS) {
    return { ok: false, error: "too_many_rows", message: `Máximo ${MAX_FILAS} filas por importación.` };
  }

  return { ok: true, filas };
}

const porcentaje = new Intl.NumberFormat("es-PE", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatearTwr(valor: number | string | null | undefined): string {
  const numero = Number(valor ?? 0);
  return porcentaje.format(Number.isFinite(numero) ? numero : 0);
}
