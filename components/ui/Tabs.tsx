"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "./cn";

export type TabItem = { label: string; content: ReactNode };

/** Pestañas accesibles para agrupar tablas densas (S15 · UX-23). */
export function Tabs({ items }: { items: TabItem[] }) {
  const [activo, setActivo] = useState(0);
  const id = useId();
  const botones = useRef<Array<HTMLButtonElement | null>>([]);

  function alPulsarTecla(evento: KeyboardEvent<HTMLButtonElement>, indice: number) {
    let siguiente = indice;
    if (evento.key === "ArrowRight") siguiente = (indice + 1) % items.length;
    else if (evento.key === "ArrowLeft") siguiente = (indice - 1 + items.length) % items.length;
    else if (evento.key === "Home") siguiente = 0;
    else if (evento.key === "End") siguiente = items.length - 1;
    else return;
    evento.preventDefault();
    setActivo(siguiente);
    botones.current[siguiente]?.focus();
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Vistas de información"
        className="flex flex-wrap gap-2 border-b border-line pb-2"
      >
        {items.map((item, indice) => (
          <button
            key={item.label}
            ref={(nodo) => {
              botones.current[indice] = nodo;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${indice}`}
            aria-selected={activo === indice}
            aria-controls={`${id}-panel-${indice}`}
            tabIndex={activo === indice ? 0 : -1}
            onClick={() => setActivo(indice)}
            onKeyDown={(evento) => alPulsarTecla(evento, indice)}
            className={cn(
              "inline-flex min-h-11 items-center rounded-[var(--radius-control)] px-4 text-sm font-semibold transition-colors",
              activo === indice
                ? "bg-orion text-white"
                : "bg-white text-ink-muted hover:bg-orion-soft hover:text-orion",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item, indice) => (
        <div
          key={item.label}
          role="tabpanel"
          id={`${id}-panel-${indice}`}
          aria-labelledby={`${id}-tab-${indice}`}
          hidden={activo !== indice}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
