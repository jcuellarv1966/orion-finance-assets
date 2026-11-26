import type { Metadata } from "next";
import Link from "next/link";
import {
  diasDesde,
  etiquetaKyc,
  formatearMoneda,
  formatearPorcentaje,
  resumenCartera,
  type FilaKycPendiente,
  type FilaResumen,
} from "@/lib/domain/intranet";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Panel de operación" };
export const dynamic = "force-dynamic";

const accesos = [
  {
    href: "/intranet/cumplimiento",
    titulo: "Cumplimiento",
    detalle: "Altas KYC, DJ patrimonio y aprobación con aal2 (UC-03/04).",
  },
  {
    href: "/intranet/operaciones",
    titulo: "Operaciones",
    detalle: "Posiciones, órdenes y conciliación diaria (WF-14).",
  },
  {
    href: "/intranet/documentos",
    titulo: "Gestor documental",
    detalle: "Versiones, actas, matriz RACI e inventario (P-01 a P-04).",
  },
];

export default async function IntranetPage() {
  const supabase = await createClient();
  const [{ data: resumenes, error: errorResumen }, { data: pendientes, error: errorKyc }] =
    await Promise.all([
      supabase
        .schema("app")
        .from("vw_client_summary")
        .select("client_id,code,legal_name,kyc_status,aum,twr")
        .order("aum", { ascending: false })
        .limit(200),
      supabase
        .schema("app")
        .from("vw_pending_kyc")
        .select("kyc_id,code,legal_name,status,created_at")
        .order("created_at", { ascending: true })
        .limit(50),
    ]);

  const kpis = resumenCartera((resumenes ?? []) as FilaResumen[]);
  const expedientes = (pendientes ?? []) as FilaKycPendiente[];
  const huboError = Boolean(errorResumen || errorKyc);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-13 · Intranet
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          Panel de operación
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Datos agregados autorizados por RLS. Las consultas se ejecutan en servidor con la
          sesión verificada (aal2); nunca se expone información patrimonial del público.
        </p>
      </div>

      {huboError && (
        <p
          role="status"
          className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800"
        >
          No se pudieron cargar todos los datos operativos. Verifica los permisos del rol o
          inténtalo de nuevo.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Clientes", String(kpis.clientes)],
          ["AUM consolidado", formatearMoneda(kpis.aum)],
          ["TWR medio", formatearPorcentaje(kpis.twr)],
        ].map(([titulo, detalle]) => (
          <article key={titulo} className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-xs font-bold tracking-wide text-orion uppercase">{titulo}</h2>
            <p className="mt-2 text-2xl font-semibold text-orion-dark">{detalle}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {accesos.map((acceso) => (
          <Link
            key={acceso.href}
            href={acceso.href}
            className="rounded-xl border border-line bg-white p-5 transition-colors hover:border-orion focus-visible:outline-2 focus-visible:outline-orion"
          >
            <h2 className="text-sm font-bold text-orion">{acceso.titulo}</h2>
            <p className="mt-2 text-sm text-ink-muted">{acceso.detalle}</p>
          </Link>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-sm font-bold text-orion-dark">Expedientes pendientes</h2>
          <span className="text-[11px] tracking-wide text-ink-muted uppercase">
            Solo lectura · aprobación en S5
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Expedientes KYC pendientes</caption>
            <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Cliente</th>
                <th scope="col" className="px-5 py-3 font-semibold">Estado</th>
                <th scope="col" className="px-5 py-3 font-semibold">Días en cola</th>
              </tr>
            </thead>
            <tbody>
              {expedientes.length === 0 ? (
                <tr className="border-t border-line">
                  <td colSpan={3} className="px-5 py-8 text-center text-ink-muted">
                    Sin expedientes pendientes o sin acceso según RLS.
                  </td>
                </tr>
              ) : (
                expedientes.map((expediente) => {
                  const estado = etiquetaKyc(expediente.status);
                  return (
                    <tr key={expediente.kyc_id} className="border-t border-line">
                      <td className="px-5 py-3">
                        <span className="font-medium text-orion-dark">{expediente.code}</span>
                        <span className="ml-2 text-ink-muted">{expediente.legal_name}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-medium ${estado.clase}`}
                        >
                          {estado.texto}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-ink-muted">
                        {diasDesde(expediente.created_at)} d
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-ink-muted">
        ¿Necesitas la vista del cliente?{" "}
        <Link href="/extranet" className="font-semibold text-orion underline underline-offset-4">
          Ir a extranet
        </Link>
      </p>
    </section>
  );
}
