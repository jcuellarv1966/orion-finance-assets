"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Input";

type Props = { eventId: string; abierto: boolean };

/** S3-06 / S3-07 · Formulario UC-02: nombre, correo y consentimiento.
 *  S14 · validación visual con iconos y estados accesibles. */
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
      <p className="rounded-lg bg-surface px-4 py-3 text-sm text-ink-muted">
        Inscripciones cerradas. Puedes consultar la siguiente fecha en este calendario.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border-t border-line pt-5">
      <p className="text-sm font-semibold text-orion uppercase">Inscripción</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`nombre-${eventId}`}>Nombre completo</Label>
          <Input
            id={`nombre-${eventId}`}
            name="fullName"
            type="text"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            placeholder="Nombre y apellidos"
          />
        </div>
        <div>
          <Label htmlFor={`correo-${eventId}`}>Correo electrónico</Label>
          <Input
            id={`correo-${eventId}`}
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="nombre@correo.com"
          />
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm leading-6 text-ink-muted">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-4 w-4 accent-orion"
        />
        <span>
          Acepto la{" "}
          <a href="/legal#privacidad" className="text-orion underline underline-offset-2">
            política de privacidad
          </a>{" "}
          para recibir la confirmación de este seminario.
        </span>
      </label>
      <p className="text-sm leading-6 text-ink-muted">
        Solo fines educativos. No se solicitan datos patrimoniales ni se realiza
        cobro alguno.
      </p>
      <Button
        type="submit"
        disabled={!consent || enviando}
        icon={<User size={18} />}
      >
        {enviando ? "Enviando…" : "Inscribirme"}
      </Button>
      {mensaje ? (
        <p
          role="status"
          aria-live="polite"
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
            estado === "error"
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {estado === "error" ? (
            <AlertCircle size={16} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={16} aria-hidden="true" />
          )}
          {mensaje}
        </p>
      ) : null}
    </form>
  );
}
