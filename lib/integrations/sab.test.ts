import { describe, expect, it, vi } from "vitest";
import { leerConfigSab, sabConfigurado, sincronizarSab, type SabConfig } from "./sab";

const CSV = `client_code,instrument,market_value,captured_at
CLI-1,ACCION-A,100000,2026-11-24T08:00:00.000Z`;

const configHttp: SabConfig = {
  modo: "http",
  apiUrl: "https://sab.ejemplo.test/extracto.csv",
  apiToken: "token",
  port: 443,
};

describe("INT-05 · Integración SAB", () => {
  it("lee la configuración desde variables de entorno", () => {
    const config = leerConfigSab({ SAB_HOST: "sab.test", SAB_USER: "orion", SAB_REMOTE_PATH: "/salida.csv", SAB_PASSWORD: "x" });
    expect(config.modo).toBe("sftp");
    expect(config.port).toBe(22);
    expect(sabConfigurado(config)).toBe(true);
  });

  it("detecta credenciales ausentes", () => {
    expect(sabConfigurado(leerConfigSab({}))).toBe(false);
    expect(sabConfigurado(configHttp)).toBe(true);
  });

  it("descarga por HTTP con token Bearer", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => CSV,
    }) as unknown as typeof fetch;
    const { descargarExtracto } = await import("./sab");
    const texto = await descargarExtracto(configHttp, fetcher);
    expect(texto).toContain("CLI-1");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("omite la sincronización si no hay credenciales", async () => {
    const importador = vi.fn();
    const resultado = await sincronizarSab(leerConfigSab({}), importador);
    expect(resultado.omitido).toBe(true);
    expect(importador).not.toHaveBeenCalled();
  });

  it("descarga, parsea e importa filas correctamente", async () => {
    const importador = vi.fn().mockResolvedValue({ procesadas: 1, errores: [] });
    const descargar = vi.fn().mockResolvedValue(CSV);
    const resultado = await sincronizarSab(configHttp, importador, descargar);
    expect(resultado).toMatchObject({ ok: true, filas: 1, errores: [] });
    expect(importador).toHaveBeenCalledTimes(1);
  });
});
