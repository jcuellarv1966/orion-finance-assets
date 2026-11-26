/** Runner Gherkin de S10: lee los .feature y convierte cada escenario en un
 *  test de Vitest. Los escenarios @pendiente-externo se omiten con el motivo
 *  documentado en el propio archivo; nunca se simula éxito externo. */

import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { cargarFeatures, expandirEscenarios } from "./parser";
import { ejecutarPaso, type Mundo } from "./steps";

const directorio = dirname(fileURLToPath(import.meta.url));
const features = cargarFeatures(directorio);

describe("S10 · inventario de features Gherkin", () => {
  it("carga los doce casos de uso", () => {
    expect(features).toHaveLength(12);
    expect(features.map((feature) => feature.nombre)).toEqual([
      "Inicio de sesión único",
      "Registro a seminarios",
      "Alta de expediente KYC",
      "Aprobación de KYC",
      "Consulta de cartera",
      "Descarga de estados de cuenta",
      "Consulta de pagarés",
      "Firma digital de mandatos",
      "Conciliación diaria",
      "Publicación de contenido",
      "Tickets de soporte",
      "Vencimientos de pagarés",
    ]);
  });
});

for (const feature of features) {
  describe(`${feature.archivo} · ${feature.nombre}`, () => {
    for (const escenario of expandirEscenarios(feature)) {
      const etiquetas = escenario.tags.join(" ");
      const nombre = `${escenario.titulo} [${etiquetas}]`;
      const externo = escenario.tags.includes("@pendiente-externo");
      const motivo =
        escenario.notas.find((nota) => /^Motivo:/i.test(nota)) ??
        "requiere credenciales de un sistema externo";

      if (externo) {
        it.skip(`${nombre} · OMITIDO: ${motivo}`, () => {
          // Los pasos de estos escenarios lanzan un error explícito si se ejecutan.
        });
        continue;
      }

      it(nombre, async () => {
        const mundo: Mundo = {};
        for (const paso of escenario.pasos) {
          await ejecutarPaso({
            mundo,
            paso,
            caracteristica: feature.nombre,
            escenario: escenario.titulo,
            archivo: escenario.archivo,
          });
        }
      });
    }
  });
}
