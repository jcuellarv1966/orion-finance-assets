import { describe, expect, it } from "vitest";
import { validarCrearTicket, etiquetaEstadoTicket, estadoTicketColor } from "./soporte";

const CLIENTE = "30000000-0000-4000-8000-000000000001";

describe("S8 · Soporte al cliente", () => {
  it("valida la creación de un ticket correctamente", () => {
    const resultado = validarCrearTicket({
      client_id: CLIENTE,
      subject: "Problema con acceso",
      description: "No puedo entrar a mi cartera desde ayer.",
    });
    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.ticket.subject).toBe("Problema con acceso");
      expect(resultado.ticket.status).toBe("open");
    }
  });

  it("rechaza cliente inválido", () => {
    expect(validarCrearTicket({ client_id: "no-uuid", subject: "x", description: "y" })).toMatchObject({
      ok: false,
      error: "invalid_client",
    });
  });

  it("rechaza asunto muy corto", () => {
    expect(validarCrearTicket({ client_id: CLIENTE, subject: "ab", description: "desc" })).toMatchObject({
      ok: false,
      error: "invalid_subject",
    });
  });

  it("rechaza descripción muy corta", () => {
    expect(validarCrearTicket({ client_id: CLIENTE, subject: "Asunto válido", description: "cort" })).toMatchObject({
      ok: false,
      error: "invalid_description",
    });
  });

  it("rechaza descripción vacía", () => {
    expect(validarCrearTicket({ client_id: CLIENTE, subject: "Asunto válido", description: "" })).toMatchObject({
      ok: false,
      error: "invalid_description",
    });
  });

  it("etiqueta estados de ticket correctamente", () => {
    expect(etiquetaEstadoTicket("open")).toBe("Abierto");
    expect(etiquetaEstadoTicket("in_progress")).toBe("En proceso");
    expect(etiquetaEstadoTicket("resolved")).toBe("Resuelto");
    expect(etiquetaEstadoTicket("closed")).toBe("Cerrado");
    expect(etiquetaEstadoTicket("desconocido")).toBe("desconocido");
  });

  it("devuelve color de estado para UI", () => {
    expect(estadoTicketColor("open")).toContain("amber");
    expect(estadoTicketColor("resolved")).toContain("emerald");
    expect(estadoTicketColor("desconocido")).toContain("ink-muted");
  });
});
