"use client";

import { useState } from "react";

export default function DescargaDocumento({ id }: { id: string }) {
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function descargar() {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await fetch(`/api/clientes/documentos/${encodeURIComponent(id)}`, {
        headers: { "Cache-Control": "no-store" },
      });
      const datos = (await respuesta.json()) as { ok?: boolean; url?: string; message?: string };
      if (!respuesta.ok || !datos.ok || !datos.url) {
        throw new Error(datos.message ?? "No se pudo descargar.");
      }
      window.open(datos.url, "_blank", "noopener,noreferrer");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo descargar.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void descargar()}
        disabled={cargando}
        className="rounded-lg border border-line px-3 py-1 text-xs font-semibold text-orion disabled:opacity-60"
      >
        {cargando ? "Abriendo…" : "Descargar"}
      </button>
      {error && (
        <span role="alert" className="text-[11px] text-red-700">
          {error}
        </span>
      )}
    </div>
  );
}
