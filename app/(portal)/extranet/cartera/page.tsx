import type { Metadata } from "next";
import { Layers3, TrendingUp, Wallet } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { getVerifiedClaims } from "@/lib/auth/claims";
import { formatearMoneda } from "@/lib/domain/intranet";
import {
  distribuirPorInstrumento,
  formatearParticipacion,
} from "@/lib/domain/extranet";
import { formatearTwr } from "@/lib/domain/sab";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mi cartera" };
export const dynamic = "force-dynamic";

type Posicion = { instrument: string; market_value: number | string; captured_at: string };

export default async function CarteraPage() {
  const claims = await getVerifiedClaims();
  const supabase = await createClient();
  const clienteId = claims?.clientId ?? "";

  const [{ data: resumen }, { data: twr }, { data: posiciones }, { data: cliente }] =
    await Promise.all([
      supabase.schema("app").from("vw_client_summary").select("aum,twr").eq("client_id", clienteId).maybeSingle(),
      supabase.schema("app").from("vw_client_twr").select("twr,observaciones").eq("client_id", clienteId).maybeSingle(),
      supabase.schema("app").from("positions").select("instrument,market_value,captured_at").eq("client_id", clienteId).order("captured_at", { ascending: false }).limit(100),
      supabase.schema("app").from("clients").select("legal_name,code").eq("id", clienteId).maybeSingle(),
    ]);

  const filas = (posiciones ?? []) as Posicion[];
  const distribucion = distribuirPorInstrumento(filas);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-19 · UC-05 · Mi cartera
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          {cliente?.legal_name ?? "Mi cartera"}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Información actualizada tras el cierre diario. Solo se muestran posiciones de tu
          client_id; RLS impide el acceso cruzado entre clientes.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="AUM"
          value={formatearMoneda(resumen?.aum ?? 0)}
          icon={<Wallet size={22} strokeWidth={1.75} />}
        />
        <StatCard
          label="Rentabilidad 12M (TWR)"
          value={formatearTwr(twr?.twr ?? resumen?.twr ?? 0)}
          icon={<TrendingUp size={22} strokeWidth={1.75} />}
        />
        <StatCard
          label="Instrumentos"
          value={String(distribucion.length)}
          icon={<Layers3 size={22} strokeWidth={1.75} />}
        />
      </div>

      {filas.length === 0 && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          Aún no hay posiciones registradas para tu cliente. Esto no indica un error de acceso.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
          <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
            Distribución por instrumento
          </h2>
          <div className="space-y-4 p-5">
            {distribucion.length === 0 ? (
              <p className="text-sm text-ink-muted">Sin datos para graficar.</p>
            ) : (
              distribucion.map((instrumento) => (
                <div key={instrumento.instrument} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-orion-dark">{instrumento.instrument}</span>
                    <span className="text-ink-muted">
                      {formatearMoneda(instrumento.valor)} · {formatearParticipacion(instrumento.porcentaje)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface">
                    <div
                      className="h-2 rounded-full bg-orion"
                      style={{ width: `${Math.max(1, instrumento.porcentaje * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
          <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
            Detalle de posiciones
          </h2>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Detalle de posiciones de la cartera</caption>
            <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Instrumento</th>
                <th scope="col" className="px-5 py-3 font-semibold">Valor</th>
                <th scope="col" className="px-5 py-3 font-semibold">Captura</th>
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-ink-muted">
                    Sin posiciones disponibles.
                  </td>
                </tr>
              ) : (
                filas.map((fila, indice) => (
                  <tr key={`${fila.instrument}-${indice}`} className="border-t border-line">
                    <td className="px-5 py-3 font-medium text-orion-dark">{fila.instrument}</td>
                    <td className="px-5 py-3">{formatearMoneda(fila.market_value)}</td>
                    <td className="px-5 py-3 text-ink-muted">
                      {new Date(fila.captured_at).toLocaleDateString("es-PE")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
