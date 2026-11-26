import type { ReactNode } from "react";
import { cn } from "./cn";

export type Columna<T> = {
  clave: string;
  etiqueta: string;
  celda: (fila: T) => ReactNode;
};

/** Tabla en PC y tarjetas en móvil para tablas anchas (S15 · UX-27). */
export function DataTable<T>({
  columnas,
  filas,
  caption,
  vacio = "Sin datos disponibles.",
}: {
  columnas: Columna<T>[];
  filas: T[];
  caption: string;
  vacio?: string;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-surface text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              {columnas.map((columna) => (
                <th key={columna.clave} scope="col" className="px-5 py-3 font-semibold">
                  {columna.etiqueta}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 ? (
              <tr>
                <td colSpan={columnas.length} className="px-5 py-8 text-center text-ink-muted">
                  {vacio}
                </td>
              </tr>
            ) : (
              filas.map((fila, indice) => (
                <tr key={indice} className="border-t border-line">
                  {columnas.map((columna) => (
                    <td key={columna.clave} className="px-5 py-3 text-ink-muted">
                      {columna.celda(fila)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 p-4 md:hidden">
        {filas.length === 0 ? (
          <li className="text-center text-sm text-ink-muted">{vacio}</li>
        ) : (
          filas.map((fila, indice) => (
            <li
              key={indice}
              className={cn("rounded-xl border border-line bg-white p-4 shadow-[var(--shadow-card)]")}
            >
              <dl className="space-y-2">
                {columnas.map((columna) => (
                  <div key={columna.clave} className="flex items-start justify-between gap-4">
                    <dt className="text-xs font-semibold text-ink-muted">{columna.etiqueta}</dt>
                    <dd className="text-right text-sm text-orion-dark">{columna.celda(fila)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))
        )}
      </ul>
    </>
  );
}
