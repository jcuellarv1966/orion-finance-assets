import { describe, expect, it } from "vitest";
import { datosEventoErp, validarSolicitudErp } from "./erp";

describe("INT-03 · reglas ERP", () => {
  it("valida flujo, entidad y datos", () => {
    const resultado = validarSolicitudErp({
      flujo: "comision.devengada",
      entity_id: "CLI-1",
      datos: { periodo: "2026-11", monto: 1500 },
    });
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(datosEventoErp(resultado.value)).toMatchObject({
      flujo: "comision.devengada",
      entity_id: "CLI-1",
      monto: 1500,
    });
  });

  it("rechaza flujos no previstos y datos incompletos", () => {
    expect(validarSolicitudErp({ flujo: "otro", entity_id: "X", datos: {} })).toMatchObject({
      ok: false,
      error: "invalid_flow",
    });
    expect(validarSolicitudErp({ flujo: "cliente.maestro", entity_id: "", datos: {} })).toMatchObject({
      ok: false,
      error: "invalid_entity",
    });
  });
});
