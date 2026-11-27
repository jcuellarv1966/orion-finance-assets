import type { Metadata } from "next";
import { DataTable } from "@/components/ui/DataTable";
import { etiquetaKind } from "@/lib/domain/documentos";
import { createClient } from "@/lib/supabase/server";
import DescargaDocumento from "./descarga-documento";

export const metadata: Metadata = { title: "Mis documentos" };
export const dynamic = "force-dynamic";

type Documento = {
  id: string;
  kind: string;
  path: string;
  version: number;
  approved: boolean;
  created_at: string;
};

export default async function DocumentosClientePage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("documents")
    .select("id,kind,path,version,approved,created_at")
    .order("path", { ascending: true })
    .order("version", { ascending: false })
    .limit(100);

  const documentos = (data ?? []) as Documento[];

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-semibold tracking-[0.18em] text-orion uppercase">
          WF-21 · Mis documentos
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">Mis documentos</h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Versiones disponibles para tu titularidad. Los enlaces son temporales y están firmados;
          nunca se exponen rutas públicas del bucket.
        </p>
      </div>

      {error && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          No se pudieron cargar los documentos.
        </p>
      )}

      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
        <DataTable
          caption="Documentos disponibles para el cliente"
          vacio="Sin documentos disponibles para tu cliente."
          filas={documentos}
          columnas={[
            { clave: "tipo", etiqueta: "Tipo", celda: (d) => etiquetaKind(d.kind) },
            { clave: "ruta", etiqueta: "Ruta", celda: (d) => <span className="font-mono text-xs">{d.path}</span> },
            { clave: "version", etiqueta: "Versión", celda: (d) => `v${d.version}` },
            {
              clave: "accion",
              etiqueta: "Acción",
              celda: (d) => <DescargaDocumento id={d.id} />,
            },
          ]}
        />
      </div>
    </section>
  );
}
