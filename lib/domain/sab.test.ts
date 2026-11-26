import { describe, expect, it } from "vitest";
import { formatearTwr, parsearCsvSab } from "./sab";

const CSV = `client_code,instrument,market_value,quantity,captured_at
CLI-1,ACCION-A,120000.50,100,2026-11-24T08:00:00.000Z
CLI-2,BONO-B,85000,50,2026-11-24T08:00:00.000Z`;

describe("S6 · importación SAB", () => {
  it("parsea el CSV y normaliza importes y fechas", () => {
    const resultado = parsearCsvSab(CSV);
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.filas).toHaveLength(2);
    expect(resultado.filas[0]).toMatchObject({
      client_code: "CLI-1",
      instrument: "ACCION-A",
      market_value: 120000.5,
      quantity: 100,
    });
    expect(resultado.filas[0].captured_at).toBe("2026-11-24T08:00:00.000Z");
  });

  it("acepta comas, comillas escapadas y saltos de línea dentro de campos citados", () => {
    const csv = `client_code,instrument,market_value,quantity,captured_at
CLI-1,"ACCION,A",120000.50,100,2026-11-24T08:00:00.000Z
CLI-2,"BONO ""B""",85000,50,2026-11-24T08:00:00.000Z
CLI-3,"MULTI
LINEA",10,1,2026-11-24T08:00:00.000Z`;
    const resultado = parsearCsvSab(csv);
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.filas).toHaveLength(3);
    expect(resultado.filas.map((fila) => fila.instrument)).toEqual([
      "ACCION,A",
      'BONO "B"',
      "MULTI\nLINEA",
    ]);
  });

  it("acepta CRLF y omite filas inválidas", () => {
    const resultado = parsearCsvSab(
      "client_code,instrument,market_value,captured_at\r\nCLI-1,A,100,2026-11-24\r\n,BAD,10,2026-11-24\r\n",
    );
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.filas).toHaveLength(1);
  });

  it("rechaza cabeceras incorrectas y archivos vacíos", () => {
    expect(parsearCsvSab("a,b,c\n1,2,3")).toMatchObject({ ok: false, error: "invalid_header" });
    expect(parsearCsvSab("")).toMatchObject({ ok: false, error: "empty_csv" });
  });

  it("rechaza cuando no queda ninguna fila válida", () => {
    expect(
      parsearCsvSab("client_code,instrument,market_value,captured_at\nX,,,no-fecha"),
    ).toMatchObject({ ok: false, error: "no_valid_rows" });
  });

  it("formatea el TWR como porcentaje peruano", () => {
    expect(formatearTwr(0.1234)).toContain("12.34");
    expect(formatearTwr(null)).toContain("0.00");
  });
});
