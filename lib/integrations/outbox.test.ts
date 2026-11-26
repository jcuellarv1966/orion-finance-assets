import { describe, expect, it, vi } from "vitest";
import {
  comoCorreo,
  comoRegistroCrm,
  despacharPendientes,
  siguienteIntento,
  type FilaOutbox,
  type GatewayOutbox,
} from "./outbox";

const AHORA = new Date("2026-11-24T12:00:00.000Z");

function gateway(filas: FilaOutbox[]) {
  const enviados: number[] = [];
  const intentos: Array<{ id: number; attempts: number; agotado: boolean }> = [];
  const g: GatewayOutbox = {
    async listarPendientes(limite) {
      return filas.slice(0, limite);
    },
    async marcarEnviado(id) {
      enviados.push(id);
    },
    async registrarIntento(id, attempts, _error, _siguiente, agotado) {
      intentos.push({ id, attempts, agotado });
    },
  };
  return { g, enviados, intentos };
}

const correo: FilaOutbox = {
  id: 1,
  kind: "seminar_confirmation",
  recipient: "ana@example.com",
  subject: "Confirmación de inscripción",
  payload: {
    full_name: "Ana Pérez",
    event_title: "Mercados y riesgo",
    starts_at: "2026-12-10T17:00:00Z",
    status: "confirmed",
  },
  attempts: 0,
};

const crm: FilaOutbox = {
  id: 2,
  kind: "crm_registration",
  recipient: "",
  subject: null,
  payload: {
    source: "ORION_WEB",
    event_id: "20000000-0000-4000-8000-000000000001",
    full_name: "Ana Pérez",
    email: "ana@example.com",
    status: "confirmed",
    consent: true,
  },
  attempts: 0,
};

describe("despacharPendientes — FR-X04", () => {
  it("envía todos los mensajes y los marca como enviados", async () => {
    const { g, enviados, intentos } = gateway([correo, crm]);
    const ok = vi.fn(async () => {});
    const r = await despacharPendientes(
      g,
      { seminar_confirmation: ok, crm_registration: ok, erp_sync: ok, sunat_invoice: ok },
      { ahora: AHORA },
    );
    expect(r).toEqual({ procesados: 2, enviados: 2, fallidos: 0, agotados: 0 });
    expect(enviados).toEqual([1, 2]);
    expect(intentos).toEqual([]);
    expect(ok).toHaveBeenCalledTimes(2);
  });

  it("incrementa intentos con backoff y agota tras cinco fallos", async () => {
    const reintentable = { ...correo, attempts: 3 };
    const agotado = { ...crm, attempts: 4 };
    const { g, intentos } = gateway([reintentable, agotado]);
    const falla = vi.fn(async () => {
      throw new Error("SMTP caído");
    });
    const r = await despacharPendientes(
      g,
      { seminar_confirmation: falla, crm_registration: falla, erp_sync: falla, sunat_invoice: falla },
      { ahora: AHORA },
    );
    expect(r).toEqual({ procesados: 2, enviados: 0, fallidos: 2, agotados: 1 });
    expect(intentos[0]).toMatchObject({ id: 1, attempts: 4, agotado: false });
    expect(intentos[1]).toMatchObject({ id: 2, attempts: 5, agotado: true });
  });

  it("el backoff crece y se limita a una hora", () => {
    expect(siguienteIntento(1, AHORA)).toBe("2026-11-24T12:04:00.000Z");
    expect(siguienteIntento(2, AHORA)).toBe("2026-11-24T12:09:00.000Z");
    expect(siguienteIntento(20, AHORA)).toBe("2026-11-24T13:00:00.000Z");
  });

  it("respeta el límite por ejecución", async () => {
    const { g } = gateway([correo, crm]);
    const ok = vi.fn(async () => {});
    const r = await despacharPendientes(
      g,
      { seminar_confirmation: ok, crm_registration: ok, erp_sync: ok, sunat_invoice: ok },
      { ahora: AHORA, limite: 1 },
    );
    expect(r.procesados).toBe(1);
    expect(ok).toHaveBeenCalledTimes(1);
  });
});

describe("mapa de la cola", () => {
  it("convierte el correo sin inventar campos patrimoniales", () => {
    expect(comoCorreo(correo)).toEqual({
      to: "ana@example.com",
      subject: "Confirmación de inscripción",
      fullName: "Ana Pérez",
      eventTitle: "Mercados y riesgo",
      startsAt: "2026-12-10T17:00:00Z",
      status: "confirmed",
    });
  });

  it("convierte el registro para el CRM y conserva el consentimiento", () => {
    const registro = comoRegistroCrm(crm);
    expect(registro).toMatchObject({
      source: "ORION_WEB",
      email: "ana@example.com",
      consent: true,
      status: "confirmed",
    });
  });

  it("rechaza payloads incompletos", () => {
    expect(() => comoRegistroCrm({ ...crm, payload: { email: "ana@example.com" } })).toThrow(
      /incompleto/,
    );
  });
});
