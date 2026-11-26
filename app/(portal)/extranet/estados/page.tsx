import type { Metadata } from "next";
import { etiquetaPeriodo } from "@/lib/domain/extranet";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Estados de cuenta" };
export const dynamic = "force-dynamic";

type Estado = { id: string; period: string; status: string; approved_at: string | null };

export default async function EstadosPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("account_statements")
    .select("id,period,status,approved_at")
    .eq("status", "approved")
    .order("period", { ascending: false })
    .limit(50);

  const estados = (data ?? []) as Estado[];

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-20 · UC-06 · Estados de cuenta
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">Mis reportes</h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Solo se publican cierres mensuales aprobados por Operaciones. Cada descarga queda
          registrada y el PDF incluye una marca de agua con tu identidad.
        </p>
      </div>

      {error && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          No se pudieron cargar los reportes. Verifica tu sesión y permisos.
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
            <caption className="sr-only">Estados de cuenta aprobados</caption>
          <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Periodo</th>
              <th scope="col" className="px-5 py-3 font-semibold">Aprobado</th>
              <th scope="col" className="px-5 py-3 font-semibold">Acción</th>
            </tr>
          </thead>
          <tbody>
            {estados.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-5 py-8 text-center text-ink-muted">
                  Aún no hay cierres aprobados disponibles.
                </td>
              </tr>
            ) : (
              estados.map((estado) => (
                <tr key={estado.id} className="border-t border-line">
                  <td className="px-5 py-3 font-medium text-orion-dark">
                    {etiquetaPeriodo(estado.period)}
                  </td>
                  <td className="px-5 py-3 text-ink-muted">
                    {estado.approved_at
                      ? new Date(estado.approved_at).toLocaleDateString("es-PE")
                      : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <a
                      href={`/api/reportes/${estado.id}`}
                      className="rounded-lg bg-orion px-4 py-2 text-xs font-semibold text-white"
                    >
                      Descargar PDF
                    </a>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
