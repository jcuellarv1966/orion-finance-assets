"use client";

import { useState } from "react";

const CATEGORIAS = ["Todos", "Mercados", "Ahorro", "Glosario"] as const;
type Categoria = (typeof CATEGORIAS)[number];

const MATERIALES: { titulo: string; categoria: Exclude<Categoria, "Todos">; resumen: string }[] = [
  { titulo: "Cómo leer un mercado", categoria: "Mercados", resumen: "Conceptos básicos de oferta, demanda y liquidez." },
  { titulo: "Riesgo y volatilidad", categoria: "Mercados", resumen: "Diferencias entre riesgo esperado y pérdida realizada." },
  { titulo: "Fondo de emergencia", categoria: "Ahorro", resumen: "Por qué separar liquidez antes de invertir." },
  { titulo: "Ahorro programado", categoria: "Ahorro", resumen: "Hábitos y periodicidad en la construcción de ahorro." },
  { titulo: "TEA y TCEA", categoria: "Glosario", resumen: "Cómo comparar tasas en productos financieros." },
  { titulo: "Pagaré mercantil", categoria: "Glosario", resumen: "Definición, vencimiento y obligaciones del emisor." },
];

/** S3-04 · Biblioteca con categorías y filtro. Material revisado por
 *  Cumplimiento; sin recomendaciones de inversión ni descargas patrimoniales. */
export function Biblioteca() {
  const [filtro, setFiltro] = useState<Categoria>("Todos");
  const visibles =
    filtro === "Todos" ? MATERIALES : MATERIALES.filter((m) => m.categoria === filtro);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
        {CATEGORIAS.map((categoria) => (
          <button
            key={categoria}
            type="button"
            onClick={() => setFiltro(categoria)}
            aria-pressed={filtro === categoria}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              filtro === categoria
                ? "border-orion bg-orion text-white"
                : "border-line bg-white text-ink-muted hover:border-orion hover:text-orion"
            }`}
          >
            {categoria}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibles.map((material) => (
          <article key={material.titulo} className="rounded-2xl border border-line bg-white p-6">
            <p className="text-[11px] font-semibold tracking-wide text-orion uppercase">
              {material.categoria}
            </p>
            <h2 className="mt-2 text-base font-semibold text-orion-dark">{material.titulo}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{material.resumen}</p>
          </article>
        ))}
      </div>

      <p className="text-xs leading-6 text-ink-muted">
        Material revisado por Cumplimiento. Solo fines educativos; no constituye
        recomendación de inversión.
      </p>
    </div>
  );
}
