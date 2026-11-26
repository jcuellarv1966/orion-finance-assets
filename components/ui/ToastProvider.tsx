"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type Tipo = "info" | "ok" | "error";
type Aviso = { id: number; mensaje: string; tipo: Tipo };
const EVENTO = "orion:toast";

/** API mínima para emitir avisos desde componentes cliente. */
export function notificar(mensaje: string, tipo: Tipo = "info") {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: { mensaje, tipo } }));
}

/** Región de avisos global montada en el layout raíz (S15 · UX-28). */
export function ToastProvider() {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  useEffect(() => {
    let contador = 0;
    const alRecibir = (evento: Event) => {
      const detalle = (evento as CustomEvent<{ mensaje: string; tipo: Tipo }>).detail;
      contador += 1;
      const id = contador;
      setAvisos((actuales) => [...actuales, { id, ...detalle }]);
      window.setTimeout(
        () => setAvisos((actuales) => actuales.filter((aviso) => aviso.id !== id)),
        5000,
      );
    };
    window.addEventListener(EVENTO, alRecibir);
    return () => window.removeEventListener(EVENTO, alRecibir);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Avisos"
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
    >
      {avisos.map((aviso) => {
        const Icono =
          aviso.tipo === "error" ? AlertCircle : aviso.tipo === "ok" ? CheckCircle2 : Info;
        return (
          <div
            key={aviso.id}
            className="pointer-events-auto flex items-start gap-2 rounded-[var(--radius-control)] border border-line bg-white p-3 text-sm shadow-[var(--shadow-raised)]"
          >
            <Icono
              size={18}
              aria-hidden="true"
              className={
                aviso.tipo === "error" ? "text-red-700" : aviso.tipo === "ok" ? "text-emerald-700" : "text-orion"
              }
            />
            <span className="flex-1 text-slate-800">{aviso.mensaje}</span>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setAvisos((actuales) => actuales.filter((a) => a.id !== aviso.id))}
              className="text-ink-muted hover:text-orion"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
