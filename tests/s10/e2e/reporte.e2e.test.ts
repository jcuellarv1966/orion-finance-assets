/** S10 · Flujo E2E de reportería (UC-05/UC-06/UC-09): cierres aprobados,
 *  marca de agua, auditoría y aislamiento entre carteras. */

import { describe, expect, it } from "vitest";

import { distribuirPorInstrumento, puedeDescargar } from "../../../lib/domain/extranet";
import { esDiferenciaCritica } from "../../../lib/domain/intranet";
import { parsearCsvSab, formatearTwr } from "../../../lib/domain/sab";
import { claveIdempotencia, crearEvento } from "../../../lib/integrations/governance";
import { generarPdfEstadoDeCuenta } from "../../../lib/reports/pdf";
import {
  cierresVisibles,
  esInterno,
  filtrarPorRls,
  type Claims,
} from "../helpers/rls";

const AHORA = new Date("2026-11-26T12:00:00.000Z");
const CLIENTE = "30000000-0000-4000-8000-000000000001";
const OTRO_CLIENTE = "40000000-0000-4000-8000-000000000002";

const cliente: Claims = {
  sub: "user-cliente-1",
  app_role: "client",
  aal: "aal2",
  client_id: CLIENTE,
};
const otroCliente: Claims = {
  sub: "user-cliente-2",
  app_role: "client",
  aal: "aal2",
  client_id: OTRO_CLIENTE,
};
const operaciones: Claims = { sub: "user-operaciones", app_role: "operations", aal: "aal2" };
const anonimo: Claims = {};

describe("S10 E2E · Reporte: descarga aprobada y sin acceso cruzado", () => {
  it("publica el estado de cuenta solo tras la aprobación del cierre", () => {
    expect(puedeDescargar("pending")).toBe(false);
    expect(puedeDescargar("approved")).toBe(true);

    const pdf = generarPdfEstadoDeCuenta({
      cliente: "Cliente C-123",
      periodo: "octubre de 2026",
      aum: "S/ 1,000,000.00",
      twr: "8,40 %",
      instrumentos: 4,
      emitido: AHORA.toISOString(),
    });
    const texto = pdf.toString("latin1");
    expect(texto.startsWith("%PDF-1.4")).toBe(true);
    expect(texto).toContain("Titular: Cliente C-123");
    expect(texto).toContain("MARCA DE AGUA · Cliente C-123 · octubre de 2026");

    const evento = crearEvento({
      type: "statement.downloaded",
      source: "orion:extranet",
      data: { client_id: CLIENTE, periodo: "2026-10" },
      correlation_id: "corr-e2e-reporte",
      ahora: AHORA,
    });
    expect(evento).toMatchObject({ correlation_id: "corr-e2e-reporte" });
    expect(claveIdempotencia(evento, "auditoria")).toHaveLength(64);
  });

  it("evita el acceso cruzado a cierres y posiciones", () => {
    const cierres = [
      { client_id: CLIENTE, period: "2026-10", status: "approved" },
      { client_id: CLIENTE, period: "2026-11", status: "pending" },
      { client_id: OTRO_CLIENTE, period: "2026-10", status: "approved" },
    ];

    expect(cierresVisibles(cierres, cliente).map((c) => c.period)).toEqual(["2026-10"]);
    expect(cierresVisibles(cierres, otroCliente).map((c) => c.period)).toEqual(["2026-10"]);
    expect(cierresVisibles(cierres, operaciones)).toHaveLength(3);
    expect(esInterno(cliente)).toBe(false);

    const posiciones = [
      { client_id: CLIENTE, instrument: "BONO-A", market_value: 600_000 },
      { client_id: CLIENTE, instrument: "ACCION-B", market_value: 400_000 },
      { client_id: OTRO_CLIENTE, instrument: "BONO-C", market_value: 900_000 },
    ];
    const propias = filtrarPorRls(posiciones, cliente);
    expect(propias).toHaveLength(2);
    expect(distribuirPorInstrumento(propias)).toEqual([
      { instrument: "BONO-A", valor: 600_000, porcentaje: 0.6 },
      { instrument: "ACCION-B", valor: 400_000, porcentaje: 0.4 },
    ]);
    expect(JSON.stringify(propias)).not.toContain("BONO-C");
    expect(formatearTwr(0.084)).toContain("8");
  });

  it("bloquea la reportería si la conciliación detecta diferencias", () => {
    const csv =
      "client_code,instrument,market_value,captured_at\n" +
      "C-123,BONO-A,100001.50,2026-11-26T00:00:00.000Z\n";
    const parseo = parsearCsvSab(csv);
    expect(parseo.ok).toBe(true);
    if (!parseo.ok) return;

    const diferencia =
      parseo.filas[0].market_value - 100_000; // valor PMS esperado
    expect(esDiferenciaCritica(diferencia)).toBe(true);
    expect(esDiferenciaCritica(0.5)).toBe(false);
    expect(parsearCsvSab("")).toMatchObject({ ok: false, error: "empty_csv" });
  });

  it("solo expone contenido público publicado al anonimato", () => {
    const paginas = [
      { slug: "institucional", published_at: "2026-11-01T00:00:00.000Z" },
      { slug: "borrador-secreto", published_at: null },
      { slug: "futuro", published_at: "2026-12-01T00:00:00.000Z" },
    ];
    const visibles = filtrarPorRls(paginas, anonimo, { soloPublicados: true, ahora: AHORA });
    expect(visibles.map((p) => p.slug)).toEqual(["institucional"]);
    expect(filtrarPorRls(paginas, operaciones)).toHaveLength(3);
  });
});
