import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { formatearMoneda } from "@/lib/domain/intranet";
import { calcularPagare } from "@/lib/domain/pagare";

export const metadata: Metadata = { title: "Mis pagarés" };
export const dynamic = "force-dynamic";

type FilaPagare = {
  id: string;
  serial: string;
  principal: number | string;
  tea: number | string;
  withholding: number | string | null;
  due_date: string;
  status: string;
};

function renderFilaPagare(pagare: FilaPagare) {
  const calculo = calcularPagare({
    principal: Number(pagare.principal),
    tea: Number(pagare.tea),
  });
  const fecha = new Date(pagare.due_date);
  const hoy = new Date();
  const dias = Math.ceil((fecha.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
  const claseEstado =
    pagare.status === "approved"
      ? "bg-emerald-50 text-emerald-700"
      : pagare.status === "rejected"
      ? "bg-red-50 text-red-700"
      : "bg-slate-100 text-ink-muted";
  const claseVencimiento = dias <= 15 ? "text-red-700 font-semibold" : "text-ink-muted";

  return (
    <tr key={pagare.id} className="border-t border-line">
      <td className="px-5 py-3 font-medium text-orion-dark">{pagare.serial}</td>
      <td className="px-5 py-3">{formatearMoneda(pagare.principal)}</td>
      <td className="px-5 py-3 text-ink-muted">
        {(Number(pagare.tea) * 100).toFixed(2)}%
      </td>
      <td className="px-5 py-3">{formatearMoneda(calculo.interesBruto)}</td>
      <td className="px-5 py-3">{formatearMoneda(calculo.retencionIr)}</td>
      <td className="px-5 py-3 font-semibold">{formatearMoneda(calculo.totalAPagar)}</td>
      <td className={"px-5 py-3 " + claseVencimiento}>
        {fecha.toLocaleDateString("es-PE")} ({dias} días)
      </td>
      <td className="px-5 py-3">
        <span
          className={"rounded-full px-3 py-1 text-[11px] font-medium " + claseEstado}
        >
          {pagare.status}
        </span>
      </td>
    </tr>
  );
}

export default async function PagaresPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("pagares")
    .select("id,serial,principal,tea,withholding,due_date,status")
    .order("due_date", { ascending: true });

  const filas = (data ?? []) as FilaPagare[];
  const huboError = Boolean(error);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-22 · Extranet / Pagarés
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          Mis pagarés
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Consulta los pagarés suscrito bajo tu titularidad. La retención del 5% (PDT 0617)
          se aplica automáticamente por la base de datos y no puede evitarse desde la aplicación.
        </p>
      </div>

      {huboError && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          No se pudieron cargar los pagarés. Verifica tu sesión y permisos.
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
            <caption className="sr-only">Pagarés del cliente</caption>
          <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Serial</th>
              <th scope="col" className="px-5 py-3 font-semibold">Principal</th>
              <th scope="col" className="px-5 py-3 font-semibold">TEA</th>
              <th scope="col" className="px-5 py-3 font-semibold">Interés bruto</th>
              <th scope="col" className="px-5 py-3 font-semibold">Retención 5%</th>
              <th scope="col" className="px-5 py-3 font-semibold">Total a pagar</th>
              <th scope="col" className="px-5 py-3 font-semibold">Vence</th>
              <th scope="col" className="px-5 py-3 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 ? (
              <tr className="border-t border-line">
                <td colSpan={8} className="px-5 py-8 text-center text-ink-muted">
                  No tienes pagarés registrados o no tienes acceso según RLS.
                </td>
              </tr>
            ) : (
              filas.map(renderFilaPagare)
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-ink-muted">
        El interés bruto = Principal × TEA. La retención = Interés bruto × 5% (PDT 0617).
        El total a pagar = Principal + Interés bruto − Retención. Los pagarés se liquidan por
        transferencia bancaria fuera de la plataforma; no existe botón de pago en ORIÓN.
      </p>
    </section>
  );
}
