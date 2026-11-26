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
  return (campos[indice] ?? "").trim();
}

/** Divide el CSV en registros respetando comillas, comas y saltos de línea internos (RFC 4180). */
function registrosCsv(texto: string): string[][] {
  const registros: string[][] = [];
  let campos: string[] = [];
  let campo = "";
  let enComillas = false;
  const normalizado = texto.replace(/\r\n?/g, "\n");

  for (let i = 0; i < normalizado.length; i += 1) {
    const caracter = normalizado[i];

    if (caracter === '"') {
      if (enComillas && normalizado[i + 1] === '"') {
        campo += '"';
        i += 1;
      } else if (enComillas) {
        enComillas = false;
      } else if (campo.trim() === "") {
        enComillas = true;
      } else {
        campo += caracter;
      }
      continue;
    }
    if (!enComillas && caracter === ",") {
      campos.push(campo);
      campo = "";
      continue;
    }
    if (!enComillas && caracter === "\n") {
      campos.push(campo);
      if (campos.some((parte) => parte.trim() !== "")) registros.push(campos);
      campos = [];
      campo = "";
      continue;
    }
    campo += caracter;
  }

  campos.push(campo);
  if (campos.some((parte) => parte.trim() !== "")) registros.push(campos);
  return registros;
}

export function parsearCsvSab(texto: string): ResultadoCsv {
  const registros = registrosCsv(texto);

  if (registros.length < 2) {
    return { ok: false, error: "empty_csv", message: "El archivo está vacío." };
  }

  const nombres = registros[0].map((nombre) => nombre.trim().toLowerCase());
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
  for (const campos of registros.slice(1)) {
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
