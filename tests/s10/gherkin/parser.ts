/** Parser Gherkin mínimo (español), sin dependencias nuevas.
 *  Soporta: Característica, Escenario, Esquema del escenario + Ejemplos,
 *  Dado/Cuando/Entonces/Y/Pero, tablas de datos y Doc Strings. */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Verbo = "Dado" | "Cuando" | "Entonces" | "Y" | "Pero";

export type Paso = {
  verbo: Verbo;
  texto: string;
  tabla?: string[][];
  docString?: string;
};

export type Escenario = {
  titulo: string;
  tags: string[];
  notas: string[];
  pasos: Paso[];
  esquema: boolean;
  ejemplos: Record<string, string>[];
  archivo: string;
  linea: number;
};

export type Caracteristica = {
  nombre: string;
  tags: string[];
  escenarios: Escenario[];
  archivo: string;
};

const VERBOS: Verbo[] = ["Dado", "Cuando", "Entonces", "Y", "Pero"];
const RE_PASO = /^(Dado|Cuando|Entonces|Y|Pero)\s+(.+)$/;
const RE_FILA = /^\|(.+)\|$/;

/** Normaliza comillas tipográficas y espacios para que los pasos puedan
 *  compararse de forma estable con las definiciones. */
export function normalizar(texto: string): string {
  return texto
    .replace(/[«»“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function celdas(linea: string): string[] {
  return linea
    .trim()
    .replace(/^\|+|\|+$/g, "")
    .split("|")
    .map((celda) => celda.trim());
}

export function parsearFeature(contenido: string, archivo: string): Caracteristica {
  const lineas = contenido.split(/\r?\n/);
  const caracteristica: Caracteristica = {
    nombre: "",
    tags: [],
    escenarios: [],
    archivo,
  };

  let tagsPendientes: string[] = [];
  let notasPendientes: string[] = [];
  let escenario: Escenario | null = null;
  let paso: Paso | null = null;
  let pasoActual: Paso | null = null;
  let cabecerasEjemplo: string[] = [];
  let filasEjemplo: string[][] = [];
  let enEjemplos = false;
  let enDocString = false;
  let docString: string[] = [];

  function cerrarEscenario(): void {
    if (!escenario) return;
    if (filasEjemplo.length && cabecerasEjemplo.length) {
      escenario.ejemplos = filasEjemplo.map((fila) =>
        Object.fromEntries(cabecerasEjemplo.map((nombre, i) => [nombre, fila[i] ?? ""])),
      );
    }
    escenario = null;
    paso = null;
    pasoActual = null;
    cabecerasEjemplo = [];
    filasEjemplo = [];
    enEjemplos = false;
  }

  for (let i = 0; i < lineas.length; i += 1) {
    const cruda = lineas[i];
    const linea = cruda.trim();

    if (enDocString) {
      if (linea.startsWith('"""')) {
        if (pasoActual) pasoActual.docString = docString.join("\n");
        docString = [];
        enDocString = false;
      } else {
        docString.push(cruda);
      }
      continue;
    }

    if (!linea) continue;

    if (linea.startsWith('"""')) {
      enDocString = true;
      continue;
    }

    if (linea.startsWith("#")) {
      if (/^#\s*language:/i.test(linea)) continue;
      const nota = linea.replace(/^#\s*/, "").trim();
      if (!nota) continue;
      if (escenario) escenario.notas.push(nota);
      else notasPendientes.push(nota);
      continue;
    }

    if (linea.startsWith("@")) {
      for (const tag of linea.split(/\s+/)) {
        if (tag.startsWith("@")) tagsPendientes.push(tag);
      }
      continue;
    }

    if (/^Característica:|^Caracteristica:/.test(linea)) {
      caracteristica.nombre = linea.replace(/^Característica:|^Caracteristica:/, "").trim();
      caracteristica.tags = tagsPendientes;
      tagsPendientes = [];
      notasPendientes = [];
      continue;
    }

    if (/^Antecedentes:|^Background:/.test(linea)) {
      cerrarEscenario();
      continue;
    }

    const esquema = /^Esquema del escenario:|^Scenario Outline:/.test(linea);
    if (/^Escenario:|^Scenario:/.test(linea) || esquema) {
      cerrarEscenario();
      escenario = {
        titulo: linea.replace(
          /^Esquema del escenario:|^Scenario Outline:|^Escenario:|^Scenario:/,
          "",
        ).trim(),
        tags: tagsPendientes,
        notas: notasPendientes,
        pasos: [],
        esquema,
        ejemplos: [],
        archivo,
        linea: i + 1,
      };
      caracteristica.escenarios.push(escenario);
      tagsPendientes = [];
      notasPendientes = [];
      continue;
    }

    if (/^Ejemplos:|^Examples:/.test(linea)) {
      enEjemplos = true;
      cabecerasEjemplo = [];
      filasEjemplo = [];
      continue;
    }

    if (RE_FILA.test(linea)) {
      const valor = celdas(linea);
      if (enEjemplos) {
        if (cabecerasEjemplo.length === 0) cabecerasEjemplo = valor;
        else if (valor.some((celda) => !/^[-: ]+$/.test(celda))) filasEjemplo.push(valor);
      } else if (pasoActual) {
        (pasoActual.tabla ??= []).push(valor);
      }
      continue;
    }

    enEjemplos = false;

    const coincide = RE_PASO.exec(linea);
    if (coincide && escenario) {
      const verbo = coincide[1] as Verbo;
      if (!VERBOS.includes(verbo)) continue;
      paso = { verbo, texto: coincide[2].trim() };
      escenario.pasos.push(paso);
      pasoActual = paso;
    }
  }

  cerrarEscenario();
  return caracteristica;
}

/** Sustituye los <marcadores> de un esquema por los valores de cada fila. */
export function expandirEscenarios(caracteristica: Caracteristica): Escenario[] {
  const resultado: Escenario[] = [];
  for (const escenario of caracteristica.escenarios) {
    if (!escenario.esquema || escenario.ejemplos.length === 0) {
      resultado.push(escenario);
      continue;
    }
    escenario.ejemplos.forEach((ejemplo, index) => {
      const sustituir = (texto: string) =>
        texto.replace(/<([^>]+)>/g, (_, nombre: string) => ejemplo[nombre.trim()] ?? "");
      resultado.push({
        ...escenario,
        titulo: `${escenario.titulo} · ejemplo ${index + 1} (${Object.values(ejemplo).join(", ")})`,
        esquema: false,
        pasos: escenario.pasos.map((p) => ({
          ...p,
          texto: sustituir(p.texto),
          tabla: p.tabla?.map((fila) => fila.map(sustituir)),
          docString: p.docString ? sustituir(p.docString) : undefined,
        })),
      });
    });
  }
  return resultado;
}

export function cargarFeatures(directorio: string): Caracteristica[] {
  return readdirSync(directorio)
    .filter((nombre) => nombre.endsWith(".feature"))
    .sort()
    .map((nombre) => {
      const ruta = join(directorio, nombre);
      return parsearFeature(readFileSync(ruta, "utf8"), nombre);
    });
}
