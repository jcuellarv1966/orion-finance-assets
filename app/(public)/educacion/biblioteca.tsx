"use client";

import { useState } from "react";
import {
  BookOpen,
  LayoutGrid,
  PiggyBank,
  SearchX,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

const CATEGORIAS = ["Todos", "Mercados", "Ahorro", "Glosario"] as const;
type Categoria = (typeof CATEGORIAS)[number];

const ICONOS = {
  Todos: LayoutGrid,
  Mercados: TrendingUp,
  Ahorro: PiggyBank,
  Glosario: BookOpen,
} as const;

const MATERIALES: {
  titulo: string;
  categoria: Exclude<Categoria, "Todos">;
  resumen: string;
}[] = [
  { titulo: "Cómo leer un mercado", categoria: "Mercados", resumen: "Conceptos básicos de oferta, demanda y liquidez." },
  { titulo: "Riesgo y volatilidad", categoria: "Mercados", resumen: "Diferencias entre riesgo esperado y pérdida realizada." },
  { titulo: "Fondo de emergencia", categoria: "Ahorro", resumen: "Por qué separar liquidez antes de invertir." },
  { titulo: "Ahorro programado", categoria: "Ahorro", resumen: "Hábitos y periodicidad en la construcción de ahorro." },
  { titulo: "TEA y TCEA", categoria: "Glosario", resumen: "Cómo comparar tasas en productos financieros." },
  { titulo: "Pagaré mercantil", categoria: "Glosario", resumen: "Definición, vencimiento y obligaciones del emisor." },
];

/** S3-04 · Biblioteca con categorías y filtro. S14 · chips con iconos,
 *  tarjetas con miniatura y estado vacío accesible. */
export function Biblioteca() {
  const [filtro, setFiltro] = useState<Categoria>("Todos");
  const visibles =
    filtro === "Todos" ? MATERIALES : MATERIALES.filter((m) => m.categoria === filtro);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
        {CATEGORIAS.map((categoria) => {
          const Icono = ICONOS[categoria];
          const activo = filtro === categoria;
          return (
            <button
              key={categoria}
              type="button"
              onClick={() => setFiltro(categoria)}
              aria-pressed={activo}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                activo
                  ? "border-orion bg-orion text-white"
                  : "border-line bg-white text-ink-muted hover:border-orion hover:text-orion"
              }`}
            >
              <Icono size={16} aria-hidden="true" />
              {categoria}
            </button>
          );
        })}
      </div>

      {visibles.length === 0 ? (
        <EmptyState
          title="No hay material en esta categoría"
          description="Prueba con otra categoría o vuelve a consultar más adelante."
          icon={<SearchX size={24} strokeWidth={1.75} />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:gap-6">
          {visibles.map((material) => {
            const Icono = ICONOS[material.categoria];
            return (
              <Card key={material.titulo} padded={false} className="overflow-hidden">
                <div
                  aria-hidden="true"
                  className="flex h-24 items-center justify-center bg-gradient-to-br from-orion-soft to-white text-orion"
                >
                  <Icono size={36} strokeWidth={1.5} />
                </div>
                <div className="p-5">
                  <Badge tone="info">{material.categoria}</Badge>
                  <h2 className="mt-3 text-base font-semibold text-orion-dark">
                    {material.titulo}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-ink-muted">{material.resumen}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-sm leading-6 text-ink-muted">
        Material revisado por Cumplimiento. Solo fines educativos; no constituye
        recomendación de inversión.
      </p>
    </div>
  );
}
