import { afterEach, describe, expect, it, vi } from "vitest";
import { crearEvento } from "./governance";
import { enviarEventoErp, erpConfigurado } from "./erp";

afterEach(() => vi.unstubAllEnvs());

const evento = crearEvento({
  type: "cliente.maestro",
  source: "orion:intranet",
  data: { entity_id: "CLI-1" },
  event_id: "evt-erp-1",
  correlation_id: "corr-erp-1",
});

describe("INT-03 · ERP", () => {
  it("no llama al ERP sin credenciales", async () => {
    vi.stubEnv("ERP_API_URL", "");
    vi.stubEnv("ERP_API_TOKEN", "");
    const fetcher = vi.fn();
    expect(erpConfigurado()).toBe(false);
    await expect(enviarEventoErp(evento, fetcher as unknown as typeof fetch)).rejects.toThrow(
      /no configurados/,
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("publica el evento con token, idempotencia y correlation_id", async () => {
    vi.stubEnv("ERP_API_URL", "https://erp.example.com/api/eventos");
    vi.stubEnv("ERP_API_TOKEN", "token-erp");
    const fetcher = vi.fn(async () => new Response(null, { status: 202 }));
    await enviarEventoErp(evento, fetcher as unknown as typeof fetch);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(url).toBe("https://erp.example.com/api/eventos");
    expect(headers.authorization).toBe("Bearer token-erp");
    expect(headers["x-correlation-id"]).toBe("corr-erp-1");
    expect(headers["x-idempotency-key"]).toHaveLength(64);
  });

  it("lanza error cuando el ERP responde distinto de 2xx", async () => {
    vi.stubEnv("ERP_API_URL", "https://erp.example.com/api/eventos");
    vi.stubEnv("ERP_API_TOKEN", "token-erp");
    const fetcher = vi.fn(async () => new Response(null, { status: 500 }));
    await expect(enviarEventoErp(evento, fetcher as unknown as typeof fetch)).rejects.toThrow(
      /HTTP 500/,
    );
  });
});
