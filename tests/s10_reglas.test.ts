import { describe, expect, it } from "vitest";
import { validarSolicitudErp } from "../lib/domain/erp";
import { validarSolicitudEmision, retencionPdt0617 } from "../lib/domain/sunat";
import {
  etiquetaEstadoKyc,
  validarAltaKyc,
  validarRevisionKyc,
} from "../lib/domain/kyc";
import { estadoTicketColor, validarCrearTicket } from "../lib/domain/soporte";
import { parsearCsvSab } from "../lib/domain/sab";
import { etiquetaKyc } from "../lib/domain/intranet";

const UUID = "00000000-0000-4000-8000-000000000001";
const CABECERA = "client_code,instrument,market_value,captured_at";

describe("S10 · cobertura de reglas de negocio (casos límite)", () => {
  it("ERP rechaza payload no objeto y datos no objeto", () => {
    expect(validarSolicitudErp(null)).toMatchObject({ ok: false, error: "invalid_payload" });
    expect(validarSolicitudErp([1])).toMatchObject({ ok: false, error: "invalid_payload" });
    expect(
      validarSolicitudErp({ flujo: "cliente.maestro", entity_id: "CLI-1", datos: [] }),
    ).toMatchObject({ ok: false, error: "invalid_data" });
  });

  it("SUNAT rechaza payload, tipo, cliente, descripción, monto y fecha inválidos", () => {
    expect(validarSolicitudEmision(null)).toMatchObject({ ok: false, error: "invalid_payload" });
    expect(validarSolicitudEmision({ tipo: "nota" })).toMatchObject({ ok: false, error: "invalid_tipo" });
    expect(validarSolicitudEmision({ tipo: "factura", cliente_id: "  " })).toMatchObject({
      ok: false,
      error: "invalid_client",
    });
    expect(
      validarSolicitudEmision({ tipo: "factura", cliente_id: "CLI-1", descripcion: "ab", monto: 10, fecha: "2026-11-01" }),
    ).toMatchObject({ ok: false, error: "invalid_description" });
    expect(
      validarSolicitudEmision({ tipo: "factura", cliente_id: "CLI-1", descripcion: "Comisión", monto: 0, fecha: "2026-11-01" }),
    ).toMatchObject({ ok: false, error: "invalid_amount" });
    expect(
      validarSolicitudEmision({ tipo: "factura", cliente_id: "CLI-1", descripcion: "Comisión", monto: 10, fecha: "no-fecha" }),
    ).toMatchObject({ ok: false, error: "invalid_date" });
    expect(retencionPdt0617("abc")).toBe(0);
    expect(retencionPdt0617(-10)).toBe(0);
  });

  it("KYC rechaza payloads inválidos y fecha futura; etiquetas cubiertas", () => {
    expect(validarAltaKyc(null)).toMatchObject({ ok: false, error: "invalid_payload" });
    expect(
      validarAltaKyc({ clientId: UUID, djPatrimonio: 500000, djDate: "2999-01-01" }),
    ).toMatchObject({ ok: false, error: "invalid_date" });
    expect(validarRevisionKyc([1])).toMatchObject({ ok: false, error: "invalid_payload" });
    expect(etiquetaEstadoKyc("in_review").texto).toBe("En revisión");
    expect(etiquetaEstadoKyc("rejected").texto).toBe("Rechazado");
    expect(etiquetaKyc("rejected").texto).toBe("Rechazado");
  });

  it("Soporte rechaza payload no objeto y cubre colores de estado", () => {
    expect(validarCrearTicket(null)).toMatchObject({ ok: false, error: "invalid_payload" });
    expect(estadoTicketColor("in_progress")).toContain("blue");
    expect(estadoTicketColor("resolved")).toContain("emerald");
    expect(estadoTicketColor("closed")).toContain("slate");
  });

  it("CSV SAB tolera comillas dentro de campo y limita el número de filas", () => {
    const conComilla = `${CABECERA}\nCLI1,B"ONO,100,2026-11-01T00:00:00Z`;
    const resultado = parsearCsvSab(conComilla);
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.filas[0].instrument).toBe('B"ONO');

    const muchasFilas = [
      CABECERA,
      ...Array.from({ length: 5001 }, (_, i) => `CLI${i},ACCION,100,2026-11-01T00:00:00Z`),
    ].join("\n");
    expect(parsearCsvSab(muchasFilas)).toMatchObject({ ok: false, error: "too_many_rows" });
  });
});
