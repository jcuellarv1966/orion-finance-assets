"use client";

import { useState } from "react";
import { Download } from "lucide-react";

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
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-orion disabled:opacity-60"
      >
        <Download size={15} aria-hidden="true" />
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
