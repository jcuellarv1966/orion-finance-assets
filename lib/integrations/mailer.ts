import nodemailer from "nodemailer";

/**
 * INT-06 · SMTP institucional (S3-08).
 *
 * El correo se envía desde la cola `app.notification_outbox`, nunca desde el
 * request público: el visitante no espera a SMTP y una caída del proveedor no
 * pierde la inscripción. Si faltan credenciales, el worker marca el reintento.
 */

const PLACEHOLDERS = new Set(["", "reemplazar", "fake_mail_password", "cambiar"]);

function valor(name: string): string {
  return (process.env[name] ?? "").trim();
}

export function smtpConfigurado(): boolean {
  const pass = valor("SMTP_PASS");
  return !PLACEHOLDERS.has(pass.toLowerCase());
}

export type CorreoSeminario = {
  to: string;
  subject: string;
  fullName: string;
  eventTitle: string;
  startsAt: string;
  status: "confirmed" | "waitlist";
};

function plantillaTexto(d: CorreoSeminario): string {
  const fecha = new Date(d.startsAt);
  const cuando = Number.isNaN(fecha.getTime())
    ? d.startsAt
    : fecha.toLocaleString("es-PE", { dateStyle: "long", timeStyle: "short" });
  const estado =
    d.status === "confirmed"
      ? "Tu inscripción ha sido confirmada."
      : "El evento está completo; has quedado en lista de espera. Te avisaremos si se libera un cupo.";
  return [
    `Estimado/a ${d.fullName}:`,
    "",
    estado,
    "",
    `Seminario: ${d.eventTitle}`,
    `Fecha: ${cuando}`,
    "",
    "Este mensaje corresponde únicamente a una inscripción educativa. ORIÓN no solicita datos patrimoniales por correo ni realiza captación pública.",
    "",
    "ORIÓN · Gestión de Inversiones y Patrimonio",
  ].join("\n");
}

function plantillaHtml(d: CorreoSeminario): string {
  const escaped = (s: string) =>
    s.replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
    );
  const fecha = new Date(d.startsAt);
  const cuando = Number.isNaN(fecha.getTime())
    ? d.startsAt
    : fecha.toLocaleString("es-PE", { dateStyle: "long", timeStyle: "short" });
  const estado =
    d.status === "confirmed"
      ? "Tu inscripción ha sido <strong>confirmada</strong>."
      : "El evento está completo; has quedado en <strong>lista de espera</strong>. Te avisaremos si se libera un cupo.";
  return `<div style="background:#EEF1F5;padding:24px;font-family:Arial,sans-serif;color:#6B7787">
  <div style="max-width:560px;margin:auto;background:#fff;border-radius:12px;padding:28px">
    <p style="color:#0047AB;font-weight:bold;letter-spacing:.2em;margin:0 0 16px">ORIÓN</p>
    <p style="color:#6B7787;font-size:13px">Estimado/a ${escaped(d.fullName)}:</p>
    <p style="color:#6B7787;font-size:14px;line-height:1.6">${estado}</p>
    <table style="width:100%;border-collapse:collapse;margin:18px 0">
      <tr><td style="padding:8px 0;color:#6B7787;font-size:12px">Seminario</td>
          <td style="padding:8px 0;color:#0047AB;font-size:13px">${escaped(d.eventTitle)}</td></tr>
      <tr><td style="padding:8px 0;color:#6B7787;font-size:12px">Fecha</td>
          <td style="padding:8px 0;color:#0047AB;font-size:13px">${escaped(cuando)}</td></tr>
    </table>
    <p style="color:#6B7787;font-size:11px;line-height:1.5;border-top:1px solid #EEF1F5;padding-top:14px">
      Solo fines educativos. ORIÓN no solicita datos patrimoniales por correo ni realiza captación pública.
    </p>
  </div>
</div>`;
}

export function crearTransporte() {
  if (!smtpConfigurado()) {
    throw new Error("SMTP_PASS no configurado: el correo queda reintentos pendientes.");
  }
  const puerto = Number(valor("SMTP_PORT") || "587");
  return nodemailer.createTransport({
    host: valor("SMTP_HOST") || "smtp.gmail.com",
    port: puerto,
    secure: puerto === 465,
    auth: { user: valor("SMTP_USER"), pass: valor("SMTP_PASS") },
  });
}

export async function enviarConfirmacionSeminario(d: CorreoSeminario): Promise<void> {
  const transporte = crearTransporte();
  const sender = valor("SMTP_SENDER_NAME") || "ORIÓN";
  await transporte.sendMail({
    from: `"${sender}" <${valor("SMTP_USER")}>`,
    to: d.to,
    subject: d.subject,
    text: plantillaTexto(d),
    html: plantillaHtml(d),
  });
}
