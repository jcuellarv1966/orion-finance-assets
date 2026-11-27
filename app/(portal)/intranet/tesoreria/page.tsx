import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { formatearMoneda } from "@/lib/domain/intranet";

export const metadata: Metadata = { title: "Tesorería - Vencimientos" };
export const dynamic = "force-dynamic";

type FilaVencimiento = {
  id: string;
  serial: string;
  client_code: string;
  legal_name: string;
  principal: string;
  withholding: string;
  due_date: string;
  status: string;
};

type FilaSapExtract = {
  id: string;
  serial: string;
  principal: string;
  withholding: string;
  due_date: string;
  status: string;
  clients: Array<{ code: string; legal_name: string }>;
};

function renderFilaVencimiento(f: FilaVencimiento) {
  const fecha = new Date(f.due_date);
  const hoy = new Date();
  const dias = Math.ceil((fecha.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
  const claseVencimiento = dias <= 15 ? "text-red-700 font-semibold" : "text-ink-muted";
  const claseEstado =
    f.status === "active"
      ? "bg-amber-50 text-amber-700"
      : "bg-slate-100 text-ink-muted";

  return (
    <tr key={f.id} className="border-t border-line">
      <td className="px-5 py-3 font-medium text-orion-dark">{f.serial}</td>
      <td className="px-5 py-3">{f.client_code} - {f.legal_name}</td>
      <td className="px-5 py-3">{formatearMoneda(f.principal)}</td>
      <td className="px-5 py-3">{formatearMoneda(f.withholding)}</td>
      <td className={"px-5 py-3 " + claseVencimiento}>
        {fecha.toLocaleDateString("es-PE")} ({dias} días)
      </td>
      <td className="px-5 py-3">
        <span className={"rounded-full px-3 py-1 text-[11px] font-medium " + claseEstado}>
          {f.status}
        </span>
      </td>
    </tr>
  );
}

export default async function TesoreriaPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("pagares")
    .select("id, serial, principal, withholding, due_date, status, clients!inner(code, legal_name)")
    .gte("due_date", new Date().toISOString().split("T")[0])
    .order("due_date", { ascending: true });

  const filas = (data ?? []).map((f: FilaSapExtract) => ({
    id: f.id,
    serial: f.serial,
    client_code: f.clients?.[0]?.code ?? "",
    legal_name: f.clients?.[0]?.legal_name ?? "",
    principal: f.principal,
    withholding: f.withholding,
    due_date: f.due_date,
    status: f.status,
  })) as FilaVencimiento[];
  const huboError = Boolean(error);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-17 · Tesorería
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          Gestión de vencimientos de pagaré
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Consulta los pagarés próximos a vencer (15 días). Los vencimientos críticos
          requieren atención de tesorería para la liquidación bancaria fuera de la plataforma.
        </p>
      </div>

      {huboError && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          No se pudieron cargar los vencimientos. Verifica tu sesión y permisos.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Pagarés por vencer", String(filas.length)],
          ["Vencimientos críticos", String(filas.length)],
          ["Total principal", formatearMoneda(filas.reduce((s, f) => s + Number(f.principal), 0))],
        ].map(([titulo, detalle]) => (
          <article key={titulo} className="tarjeta-suave rounded-xl border border-line bg-white p-5">
            <h2 className="text-xs font-bold tracking-wide text-orion uppercase">{titulo}</h2>
            <p className="mt-2 text-2xl font-semibold text-orion-dark">{detalle}</p>
          </article>
        ))}
      </div>

      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
            <caption className="sr-only">Vencimientos de pagarés</caption>
          <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Serial</th>
              <th scope="col" className="px-5 py-3 font-semibold">Cliente</th>
              <th scope="col" className="px-5 py-3 font-semibold">Principal</th>
              <th scope="col" className="px-5 py-3 font-semibold">Retención 5%</th>
              <th scope="col" className="px-5 py-3 font-semibold">Vence</th>
              <th scope="col" className="px-5 py-3 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 ? (
              <tr className="border-t border-line">
                <td colSpan={6} className="px-5 py-8 text-center text-ink-muted">
                  No hay pagarés próximos a vencer.
                </td>
              </tr>
            ) : (
              filas.map(renderFilaVencimiento)
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-ink-muted">
        La retención PDT 0617 (5%) se aplica sobre el interés bruto y se liquida por
        transferencia bancaria fuera de la plataforma.
      </p>
    </section>
  );
}
