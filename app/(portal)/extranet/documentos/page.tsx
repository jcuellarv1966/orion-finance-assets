import type { Metadata } from "next";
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
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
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

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
            <caption className="sr-only">Documentos disponibles para el cliente</caption>
          <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Tipo</th>
              <th scope="col" className="px-5 py-3 font-semibold">Ruta</th>
              <th scope="col" className="px-5 py-3 font-semibold">Versión</th>
              <th scope="col" className="px-5 py-3 font-semibold">Acción</th>
            </tr>
          </thead>
          <tbody>
            {documentos.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-ink-muted">
                  Sin documentos disponibles para tu cliente.
                </td>
              </tr>
            ) : (
              documentos.map((documento) => (
                <tr key={documento.id} className="border-t border-line">
                  <td className="px-5 py-3">{etiquetaKind(documento.kind)}</td>
                  <td className="px-5 py-3 font-mono text-xs text-ink-muted">{documento.path}</td>
                  <td className="px-5 py-3">v{documento.version}</td>
                  <td className="px-5 py-3">
                    <DescargaDocumento id={documento.id} />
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
