import { afterEach, describe, expect, it, vi } from "vitest";
import { crearEvento } from "./governance";
import { enviarComprobanteSunat, sunatConfigurado } from "./sunat";

afterEach(() => vi.unstubAllEnvs());

const evento = crearEvento({
  type: "comprobante.emision",
  source: "orion:intranet",
  data: { tipo: "factura", monto: 1000 },
  event_id: "evt-sunat-1",
  correlation_id: "corr-sunat-1",
});

describe("INT-04 · SUNAT", () => {
  it("no llama a SUNAT sin credenciales", async () => {
    vi.stubEnv("SUNAT_API_URL", "");
    vi.stubEnv("SUNAT_API_TOKEN", "");
    vi.stubEnv("SUNAT_RUC", "");
    const fetcher = vi.fn();
    expect(sunatConfigurado()).toBe(false);
    await expect(enviarComprobanteSunat(evento, fetcher as unknown as typeof fetch)).rejects.toThrow(
      /no configurados/,
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("envía el comprobante con el RUC emisor y la correlación", async () => {
    vi.stubEnv("SUNAT_API_URL", "https://sunat.example.com/api/comprobantes");
    vi.stubEnv("SUNAT_API_TOKEN", "token-sunat");
    vi.stubEnv("SUNAT_RUC", "20600000001");
    const fetcher = vi.fn(async () => new Response(null, { status: 200 }));
    await enviarComprobanteSunat(evento, fetcher as unknown as typeof fetch);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    const cuerpo = JSON.parse(init.body as string) as {
      data: { ruc_emisor: string };
    };
    expect(url).toBe("https://sunat.example.com/api/comprobantes");
    expect(headers["x-correlation-id"]).toBe("corr-sunat-1");
    expect(cuerpo.data.ruc_emisor).toBe("20600000001");
  });
});
