"use client";

import { useState, type FormEvent } from "react";

type Props = { eventId: string; abierto: boolean };

/** S3-06 / S3-07 · Formulario UC-02: nombre, correo y consentimiento. */
export function RegistrationForm({ eventId, abierto }: Props) {
  const [consent, setConsent] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [estado, setEstado] = useState<"idle" | "ok" | "error">("idle");
  const [mensaje, setMensaje] = useState("");

  async function handleSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);

    setEnviando(true);
    setEstado("idle");
    try {
      const respuesta = await fetch("/api/seminarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          fullName: datos.get("fullName"),
          email: datos.get("email"),
          consent,
        }),
      });
      const resultado = (await respuesta.json()) as { ok: boolean; message?: string };
      if (!respuesta.ok) {
        setEstado("error");
        setMensaje(resultado.message ?? "No se pudo completar la inscripción.");
        return;
      }
      setEstado("ok");
      setMensaje(resultado.message ?? "Inscripción confirmada");
      formulario.reset();
      setConsent(false);
    } catch {
      setEstado("error");
      setMensaje("No se pudo conectar. Intenta nuevamente.");
    } finally {
      setEnviando(false);
    }
  }

  if (!abierto) {
    return (
      <p className="rounded-lg bg-surface px-4 py-3 text-xs text-ink-muted">
        Inscripciones cerradas. Puedes consultar la siguiente fecha en este calendario.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border-t border-line pt-5">
      <p className="text-xs font-semibold text-orion uppercase">Inscripción</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs text-ink-muted">
          Nombre completo
          <input
            name="fullName"
            type="text"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-orion-dark"
          />
        </label>
        <label className="space-y-1 text-xs text-ink-muted">
          Correo electrónico
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-orion-dark"
          />
        </label>
      </div>
      <label className="flex items-start gap-2 text-xs leading-5 text-ink-muted">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-orion"
        />
        <span>
          Acepto la{" "}
          <a href="/legal#privacidad" className="text-orion underline underline-offset-2">
            política de privacidad
          </a>{" "}
          para recibir la confirmación de este seminario.
        </span>
      </label>
      <p className="text-[11px] leading-5 text-ink-muted">
        Solo fines educativos. No se solicitan datos patrimoniales ni se realiza
        cobro alguno.
      </p>
      <button
        type="submit"
        disabled={!consent || enviando}
        className="rounded-lg bg-orion px-5 py-2.5 text-sm font-semibold text-white enabled:hover:bg-orion-dark disabled:cursor-not-allowed disabled:opacity-50"
      >
        {enviando ? "Enviando…" : "Inscribirme"}
      </button>
      {mensaje ? (
        <p
          role="status"
          aria-live="polite"
          className={`text-xs font-medium ${estado === "error" ? "text-red-700" : "text-orion"}`}
        >
          {mensaje}
        </p>
      ) : null}
    </form>
  );
}
