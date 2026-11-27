import type { Metadata } from "next";
import { agruparPorRuta, type FilaDocumento } from "@/lib/domain/documentos";
import { INVENTARIO, RACI } from "@/lib/domain/intranet";
import { createClient } from "@/lib/supabase/server";
import GestorDocumentos from "./gestor-documentos";

export const metadata: Metadata = { title: "Gestor documental" };
export const dynamic = "force-dynamic";

export default async function DocumentosPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("documents")
    .select("id,kind,path,version,approved,approved_at,created_at")
    .order("path", { ascending: true })
    .order("version", { ascending: false })
    .limit(200);

  const documentos = agruparPorRuta((data ?? []) as FilaDocumento[]);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          P-01 a P-04 · Gestión documental
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          Gestor documental
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Control de versiones, aprobación de Cumplimiento y trazabilidad en audit_log. Las
          escrituras se validan en la base de datos; la carga de archivos requiere un bucket
          de Storage y se habilita en una iteración posterior.
        </p>
      </div>

      <GestorDocumentos documentos={documentos} sinAcceso={Boolean(error)} />

      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
        <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
          Matriz RACI
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Matriz RACI</caption>
            <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Proceso</th>
                <th scope="col" className="px-5 py-3 font-semibold">Responsable</th>
                <th scope="col" className="px-5 py-3 font-semibold">Aprobador</th>
                <th scope="col" className="px-5 py-3 font-semibold">Consultado</th>
                <th scope="col" className="px-5 py-3 font-semibold">Informado</th>
              </tr>
            </thead>
            <tbody>
              {RACI.map((fila) => (
                <tr key={fila.proceso} className="border-t border-line">
                  <td className="px-5 py-3 font-medium text-orion-dark">{fila.proceso}</td>
                  <td className="px-5 py-3 text-ink-muted">{fila.responsable}</td>
                  <td className="px-5 py-3 text-ink-muted">{fila.aprobador}</td>
                  <td className="px-5 py-3 text-ink-muted">{fila.consultado}</td>
                  <td className="px-5 py-3 text-ink-muted">{fila.informado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
        <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
          Inventario operativo
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Inventario operativo</caption>
            <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Objeto</th>
                <th scope="col" className="px-5 py-3 font-semibold">Propósito</th>
                <th scope="col" className="px-5 py-3 font-semibold">Acceso</th>
              </tr>
            </thead>
            <tbody>
              {INVENTARIO.map((fila) => (
                <tr key={fila.objeto} className="border-t border-line">
                  <td className="px-5 py-3 font-mono text-xs text-orion">{fila.objeto}</td>
                  <td className="px-5 py-3 text-ink-muted">{fila.proposito}</td>
                  <td className="px-5 py-3 text-ink-muted">{fila.acceso}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
