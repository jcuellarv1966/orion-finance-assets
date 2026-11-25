/** Reglas puras para tickets de soporte (UC-11). */

export type SoporteTicket = {
  id: string;
  client_id: string;
  subject: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export type CrearTicketInput = {
  client_id: string;
  subject: string;
  description: string;
};

export type ResultadoCrearTicket =
  | { ok: true; ticket: SoporteTicket }
  | { ok: false; error: string; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validarCrearTicket(input: unknown): ResultadoCrearTicket {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, error: "invalid_payload", message: "Solicitud no válida." };
  }

  const datos = input as Record<string, unknown>;
  const client_id = typeof datos.client_id === "string" ? datos.client_id.trim() : "";
  const subject = typeof datos.subject === "string" ? datos.subject.trim() : "";
  const description = typeof datos.description === "string" ? datos.description.trim() : "";

  if (!UUID.test(client_id)) {
    return { ok: false, error: "invalid_client", message: "Selecciona un cliente válido." };
  }

  if (subject.length < 3 || subject.length > 200) {
    return {
      ok: false,
      error: "invalid_subject",
      message: "El asunto debe tener entre 3 y 200 caracteres.",
    };
  }

  if (description.length < 5 || description.length > 2000) {
    return {
      ok: false,
      error: "invalid_description",
      message: "La descripción debe tener entre 5 y 2000 caracteres.",
    };
  }

  return {
    ok: true,
    ticket: {
      id: "",
      client_id,
      subject,
      description,
      status: "open",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  };
}

export function estadoTicketColor(status: string): string {
  switch (status) {
    case "open":
      return "text-amber-700 bg-amber-50";
    case "in_progress":
      return "text-blue-700 bg-blue-50";
    case "resolved":
      return "text-emerald-700 bg-emerald-50";
    case "closed":
      return "text-slate-700 bg-slate-50";
    default:
      return "text-ink-muted";
  }
}

export function etiquetaEstadoTicket(status: string): string {
  switch (status) {
    case "open":
      return "Abierto";
    case "in_progress":
      return "En proceso";
    case "resolved":
      return "Resuelto";
    case "closed":
      return "Cerrado";
    default:
      return status;
  }
}
