"use client";

/** S13 · Ruta de navegación del portal autenticado (UX-11). */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

const ETIQUETAS: Record<string, string> = {
  portal: "Panel",
  intranet: "Intranet",
  extranet: "Extranet",
  cumplimiento: "Cumplimiento",
  operaciones: "Operaciones",
  documentos: "Documentos",
  tesoreria: "Tesorería",
  cartera: "Cartera",
  estados: "Estados",
  pagares: "Pagarés",
  soporte: "Soporte",
  firma: "Firma",
};

export function PortalBreadcrumbs() {
  const ruta = usePathname();
  const segmentos = ruta.split("/").filter(Boolean);
  const etiquetas = segmentos.map((s) => ETIQUETAS[s] ?? s);
  const ultimo = etiquetas.length - 1;

  return (
    <nav aria-label="Ruta de navegación" className="text-sm text-ink-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link
            href="/portal"
            className="inline-flex min-h-11 items-center rounded-lg px-2 transition-colors hover:bg-orion-soft hover:text-orion"
          >
            Portal
          </Link>
        </li>
        {etiquetas.map((etiqueta, indice) => (
          <li key={`${etiqueta}-${indice}`} className="flex items-center gap-1.5">
            <ChevronRight size={14} aria-hidden="true" />
            <span
              aria-current={indice === ultimo ? "page" : undefined}
              className={
                indice === ultimo
                  ? "inline-flex min-h-11 items-center px-1 font-semibold text-orion-dark"
                  : "inline-flex min-h-11 items-center px-1"
              }
            >
              {etiqueta}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
