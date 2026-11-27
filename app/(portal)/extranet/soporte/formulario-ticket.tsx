"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { validarCrearTicket } from "@/lib/domain/soporte";

export default function FormularioTicket() {
  const [subject, setSubject] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [enviando, setEnviando] = useState(false);
  const [estado, setEstado] = useState<{ tipo: "ok" | "error"; mensaje: string } | null>(null);

  async function enviarTicket(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setEstado(null);

    const validacion = validarCrearTicket({ client_id: "", subject, description });
    if (!validacion.ok) {
      setEstado({ tipo: "error", mensaje: validacion.message });
      setEnviando(false);
      return;
    }

    try {
      const respuesta = await fetch("/api/extranet/soporte/ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validacion.ticket),
      });
      const datos = (await respuesta.json()) as { ok?: boolean; message?: string };

      if (!respuesta.ok || !datos.ok) {
        throw new Error(datos.message ?? "No se pudo crear el ticket.");
      }

      setEstado({
        tipo: "ok",
        mensaje: "Ticket creado correctamente. Te responderemos a la brevedad.",
      });
      setSubject("");
      setDescription("");
    } catch (error) {
      setEstado({
        tipo: "error",
        mensaje: error instanceof Error ? error.message : "Error desconocido.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviarTicket} className="tarjeta-suave rounded-xl border border-line bg-white p-5 space-y-4">
      <div className="space-y-2">
        <label htmlFor="subject" className="text-xs font-semibold text-ink-muted">
          Asunto
        </label>
        <input
          id="subject"
          type="text"
          required
          maxLength={200}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Ejemplo: No puedo acceder a mi cartera"
          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-orion"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="text-xs font-semibold text-ink-muted">
          Descripción
        </label>
        <textarea
          id="description"
          required
          maxLength={2000}
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe detalladamente el problema o consulta..."
          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-orion"
        />
      </div>

      <button
        type="submit"
        disabled={enviando}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-orion px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
      >
        <Send size={16} aria-hidden="true" />
        {enviando ? "Enviando…" : "Enviar ticket"}
      </button>

      {estado && (
        <p
          role={estado.tipo === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`rounded-lg p-3 text-sm ${
            estado.tipo === "error"
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {estado.mensaje}
        </p>
      )}
    </form>
  );
}
