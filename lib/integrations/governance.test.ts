import { describe, expect, it } from "vitest";
import {
  claveIdempotencia,
  correlationIdDesde,
  crearEvento,
  cuerpoErrorIntegracion,
  type EventoIntegracion,
} from "./governance";

describe("P-11 · gobernanza de integraciones", () => {
  it("crea un sobre con event_id, correlation_id y fecha ISO", () => {
    const evento = crearEvento({
      type: "erp.sync",
      source: "orion:intranet",
      data: { entity_id: "CLI-1" },
      ahora: new Date("2026-11-25T10:00:00.000Z"),
    });
    expect(evento.event_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(evento.correlation_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(evento.occurred_at).toBe("2026-11-25T10:00:00.000Z");
    expect(evento.type).toBe("erp.sync");
  });

  it("respeta los identificadores recibidos", () => {
    const evento = crearEvento({
      type: "sunat.invoice",
      source: "orion:intranet",
      data: {},
      event_id: "evt-1",
      correlation_id: " corr-1 ",
    });
    expect(evento.event_id).toBe("evt-1");
    expect(evento.correlation_id).toBe("corr-1");
  });

  it("genera una clave de idempotencia determinista por destino", () => {
    const evento: EventoIntegracion = crearEvento({
      type: "erp.sync",
      source: "orion",
      data: {},
      event_id: "evt-1",
    });
    expect(claveIdempotencia(evento, "ERP")).toBe(claveIdempotencia(evento, " erp "));
    expect(claveIdempotencia(evento, "erp")).not.toBe(claveIdempotencia(evento, "sunat"));
    expect(claveIdempotencia(evento)).toHaveLength(64);
  });

  it("lee correlation_id de la cabecera y usa UUID como respaldo", () => {
    expect(correlationIdDesde(new Headers({ "x-correlation-id": "corr-http" }))).toBe("corr-http");
    expect(correlationIdDesde(new Headers())).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("devuelve errores con code, message y correlation_id", () => {
    expect(cuerpoErrorIntegracion("upstream_502", "Fallo", "corr-1")).toEqual({
      ok: false,
      code: "upstream_502",
      message: "Fallo",
      correlation_id: "corr-1",
    });
  });
});
