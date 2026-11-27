import type { Metadata } from "next";
import { DataTable } from "@/components/ui/DataTable";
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
        <p className="text-sm font-semibold tracking-[0.18em] text-orion uppercase">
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

      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
        <DataTable
          caption="Estados de cuenta aprobados"
          vacio="Aún no hay cierres aprobados disponibles."
          filas={estados}
          columnas={[
            {
              clave: "periodo",
              etiqueta: "Periodo",
              celda: (e) => <span className="font-medium text-orion-dark">{etiquetaPeriodo(e.period)}</span>,
            },
            {
              clave: "aprobado",
              etiqueta: "Aprobado",
              celda: (e) =>
                e.approved_at ? new Date(e.approved_at).toLocaleDateString("es-PE") : "—",
            },
            {
              clave: "accion",
              etiqueta: "Acción",
              celda: (e) => (
                <a
                  href={`/api/reportes/${e.id}`}
                  className="inline-flex min-h-11 items-center rounded-lg bg-orion px-4 text-sm font-semibold text-white"
                >
                  Descargar PDF
                </a>
              ),
            },
          ]}
        />
      </div>
    </section>
  );
}
