import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import {
  crmConfigurado,
  verificarFirmaCrm,
  claveIdempotencia,
  enviarRegistroCrm,
  type RegistroCrm,
} from "./crm";
import { smtpConfigurado } from "./mailer";

afterEach(() => {
  vi.unstubAllEnvs();
});

const registro: RegistroCrm = {
  source: "ORION_WEB",
  event_id: "20000000-0000-4000-8000-000000000001",
  full_name: "Ana Pérez",
  email: "ana@example.com",
  status: "confirmed",
  consent: true,
};

describe("INT-02 · CRM", () => {
  it("verifica la firma HMAC del webhook en tiempo constante", () => {
    const cuerpo = '{"evento":"contacto.actualizado"}';
    const firma = createHmac("sha256", "secreto-de-prueba").update(cuerpo).digest("hex");
    expect(verificarFirmaCrm(cuerpo, firma, "secreto-de-prueba")).toBe(true);
    expect(verificarFirmaCrm(cuerpo, `sha256=${firma}`, "secreto-de-prueba")).toBe(true);
    expect(verificarFirmaCrm(cuerpo + " ", firma, "secreto-de-prueba")).toBe(false);
    expect(verificarFirmaCrm(cuerpo, firma, "otro-secreto")).toBe(false);
    expect(verificarFirmaCrm(cuerpo, null, "secreto-de-prueba")).toBe(false);
  });

  it("genera una clave de idempotencia estable y normalizada", () => {
    const a = claveIdempotencia(registro);
    expect(a).toBe(claveIdempotencia({ ...registro, email: "  ANA@example.com " }));
    expect(a).toHaveLength(64);
    expect(claveIdempotencia({ ...registro, email: "otro@example.com" })).not.toBe(a);
  });

  it("no llama al CRM si falta configuración", async () => {
    vi.stubEnv("CRM_API_URL", "");
    vi.stubEnv("CRM_API_TOKEN", "");
    const fetcher = vi.fn();
    expect(crmConfigurado()).toBe(false);
    await expect(enviarRegistroCrm(registro, fetcher as unknown as typeof fetch)).rejects.toThrow(
      /no configurados/,
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("publica el registro por REST con token e idempotencia", async () => {
    vi.stubEnv("CRM_API_URL", "https://crm.example.com/api/contacts");
    vi.stubEnv("CRM_API_TOKEN", "token-de-prueba");
    const fetcher = vi.fn(async () => new Response(null, { status: 201 }));
    await enviarRegistroCrm(registro, fetcher as unknown as typeof fetch);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://crm.example.com/api/contacts");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer token-de-prueba");
    expect(headers["x-idempotency-key"]).toBe(claveIdempotencia(registro));
    expect(JSON.parse(init.body as string)).toMatchObject({ consent: true });
  });
});

describe("INT-06 · SMTP", () => {
  it("detecta credenciales de relleno como no configuradas", () => {
    vi.stubEnv("SMTP_PASS", "fake_mail_password");
    expect(smtpConfigurado()).toBe(false);
    vi.stubEnv("SMTP_PASS", "abcdabcdabcdabcd");
    expect(smtpConfigurado()).toBe(true);
  });
});
