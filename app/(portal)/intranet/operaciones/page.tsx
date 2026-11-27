import type { Metadata } from "next";
import { AlertTriangle, ClipboardList, TrendingUp, Wallet } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { Tabs } from "@/components/ui/Tabs";
import { esDiferenciaCritica, formatearMoneda } from "@/lib/domain/intranet";
import { formatearTwr } from "@/lib/domain/sab";
import { createClient } from "@/lib/supabase/server";
import ImportadorSab from "./importador-sab";
import AprobadorCierres, { type CierrePendiente } from "./aprobador-cierres";

export const metadata: Metadata = { title: "Operaciones" };
export const dynamic = "force-dynamic";

type FilaOrden = {
  id: number;
  instrument: string;
  notional: number | string;
  status: string;
  created_at: string;
};

type FilaPosicion = {
  id: string;
  instrument: string;
  market_value: number | string;
  captured_at: string;
};

type FilaConciliacion = {
  client_id: string;
  pms: number | string | null;
  sab: number | string | null;
  difference: number | string | null;
  captured_on: string;
};

type FilaTwr = {
  client_id: string;
  twr: number | string | null;
  observaciones: number;
};

type FilaLog = {
  client_id: string;
  difference: number | string;
  estado: string;
  captured_on: string;
};

export default async function OperacionesPage() {
  const supabase = await createClient();
  const [
    { data: conciliacion, error: errorConc },
    { data: ordenes, error: errorOrdenes },
    { data: posiciones, error: errorPos },
    { data: twr, error: errorTwr },
    { data: log, error: errorLog },
    { count: sabRows, error: errorSab },
    { data: cierres, error: errorCierres },
  ] = await Promise.all([
    supabase
      .schema("app")
      .from("vw_daily_reconciliation")
      .select("client_id,pms,sab,difference,captured_on")
      .limit(100),
    supabase
      .schema("app")
      .from("orders")
      .select("id,instrument,notional,status,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .schema("app")
      .from("positions")
      .select("id,instrument,market_value,captured_at")
      .order("captured_at", { ascending: false })
      .limit(100),
    supabase.schema("app").from("vw_client_twr").select("client_id,twr,observaciones").limit(100),
    supabase
      .schema("app")
      .from("reconciliation_log")
      .select("client_id,difference,estado,captured_on")
      .order("captured_on", { ascending: false })
      .limit(20),
    supabase.schema("app").from("sab_extract").select("id", { count: "exact", head: true }),
    supabase.schema("app").from("account_statements").select("id,period,status").eq("status", "pending").limit(20),
  ]);

  const filasConciliacion = (conciliacion ?? []) as FilaConciliacion[];
  const filasOrdenes = (ordenes ?? []) as FilaOrden[];
  const filasPosiciones = (posiciones ?? []) as FilaPosicion[];
  const filasTwr = (twr ?? []) as FilaTwr[];
  const filasLog = (log ?? []) as FilaLog[];
  const filasCierres = (cierres ?? []) as CierrePendiente[];
  const criticas = filasConciliacion.filter((fila) => esDiferenciaCritica(fila.difference)).length;
  const bloqueos = filasLog.filter((fila) => fila.estado === "bloqueado").length;
  const sinExtracto = (sabRows ?? 0) === 0;
  const huboError = Boolean(errorConc || errorOrdenes || errorPos || errorTwr || errorLog || errorSab || errorCierres);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-14 · Intranet / PMS
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">Operaciones</h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Posiciones, conciliación real contra el extracto SAB y TWR compuesto.Las
          diferencias mayores a S/ 1 se marcan como críticas y bloquean la conciliación diaria.
        </p>
      </div>

      {huboError && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          Algunas consultas no devolvieron datos. Las políticas RLS solo permiten filas del
          cliente autorizado o de roles internos.
        </p>
      )}
      {sinExtracto && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          No hay extracto SAB importado: la columna SAB está en cero y la diferencia refleja
          todo el AUM del PMS. Importa el CSV para habilitar la conciliación real.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Órdenes visibles"
          value={String(filasOrdenes.length)}
          icon={<ClipboardList size={22} strokeWidth={1.75} />}
        />
        <StatCard
          label="Posiciones visibles"
          value={String(filasPosiciones.length)}
          icon={<Wallet size={22} strokeWidth={1.75} />}
        />
        <StatCard
          label="Diferencias críticas"
          value={String(criticas)}
          icon={<AlertTriangle size={22} strokeWidth={1.75} />}
        />
        <StatCard
          label="Bloqueos (últimos)"
          value={String(bloqueos)}
          icon={<TrendingUp size={22} strokeWidth={1.75} />}
        />
      </div>

      <ImportadorSab sinExtracto={sinExtracto} />

      <AprobadorCierres cierres={filasCierres} />

      <Tabs items={
        [
          {
            label: "Conciliación",
            content: (
              <>
      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
        <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
          Conciliación diaria (PMS vs SAB)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Conciliación diaria PMS versus SAB</caption>
            <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Cliente</th>
                <th scope="col" className="px-5 py-3 font-semibold">PMS</th>
                <th scope="col" className="px-5 py-3 font-semibold">SAB</th>
                <th scope="col" className="px-5 py-3 font-semibold">Diferencia</th>
              </tr>
            </thead>
            <tbody>
              {filasConciliacion.length === 0 ? (
                <tr className="border-t border-line">
                  <td colSpan={4} className="px-5 py-8 text-center text-ink-muted">
                    Sin filas disponibles para este rol.
                  </td>
                </tr>
              ) : (
                filasConciliacion.map((fila) => {
                  const critica = esDiferenciaCritica(fila.difference);
                  return (
                    <tr key={`${fila.client_id}-${fila.captured_on}`} className="border-t border-line">
                      <td className="px-5 py-3 font-mono text-xs text-ink-muted">
                        {fila.client_id.slice(0, 8)}
                      </td>
                      <td className="px-5 py-3">{formatearMoneda(fila.pms)}</td>
                      <td className="px-5 py-3">{formatearMoneda(fila.sab)}</td>
                      <td className="px-5 py-3">
                        <span className={critica ? "font-semibold text-red-700" : "text-ink-muted"}>
                          {formatearMoneda(fila.difference)}
                          {critica ? " · crítica" : ""}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
              </>
            ),
          },
          {
            label: "TWR y snapshots",
            content: (
              <>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
          <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
            TWR compuesto ∏(1+r) − 1
          </h2>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">TWR compuesto por cliente</caption>
            <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Cliente</th>
                <th scope="col" className="px-5 py-3 font-semibold">TWR</th>
                <th scope="col" className="px-5 py-3 font-semibold">Observaciones</th>
              </tr>
            </thead>
            <tbody>
              {filasTwr.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-ink-muted">
                    Sin suficientes posiciones para calcular TWR.
                  </td>
                </tr>
              ) : (
                filasTwr.map((fila) => (
                  <tr key={fila.client_id} className="border-t border-line">
                    <td className="px-5 py-3 font-mono text-xs text-ink-muted">
                      {fila.client_id.slice(0, 8)}
                    </td>
                    <td className="px-5 py-3 font-semibold text-orion">{formatearTwr(fila.twr)}</td>
                    <td className="px-5 py-3 text-ink-muted">{fila.observaciones}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
          <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
            Conciliaciones programadas
          </h2>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Conciliaciones programadas</caption>
            <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Fecha</th>
                <th scope="col" className="px-5 py-3 font-semibold">Cliente</th>
                <th scope="col" className="px-5 py-3 font-semibold">Diferencia</th>
                <th scope="col" className="px-5 py-3 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody>
              {filasLog.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-ink-muted">
                    Aún no hay snapshots (el cron corre a las 07:50).
                  </td>
                </tr>
              ) : (
                filasLog.map((fila, indice) => (
                  <tr key={`${fila.captured_on}-${fila.client_id}-${indice}`} className="border-t border-line">
                    <td className="px-5 py-3 text-ink-muted">{fila.captured_on}</td>
                    <td className="px-5 py-3 font-mono text-xs text-ink-muted">
                      {fila.client_id.slice(0, 8)}
                    </td>
                    <td className="px-5 py-3">{formatearMoneda(fila.difference)}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                          fila.estado === "bloqueado"
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {fila.estado === "bloqueado" ? "Bloqueado" : "OK"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
              </>
            ),
          },
          {
            label: "Órdenes y posiciones",
            content: (
              <>
      <div className="grid gap-4 lg:grid-cols-2">
        {[
          {
            titulo: "Últimas órdenes",
            columnas: ["Instrumento", "Nominal", "Estado"],
            filas: filasOrdenes.map((fila) => [fila.instrument, formatearMoneda(fila.notional), fila.status]),
            vacio: "Sin órdenes visibles.",
          },
          {
            titulo: "Últimas posiciones",
            columnas: ["Instrumento", "Valor de mercado", "Captura"],
            filas: filasPosiciones.map((fila) => [
              fila.instrument,
              formatearMoneda(fila.market_value),
              new Date(fila.captured_at).toLocaleDateString("es-PE"),
            ]),
            vacio: "Sin posiciones visibles.",
          },
        ].map((bloque) => (
          <div key={bloque.titulo} className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
            <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
              {bloque.titulo}
            </h2>
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{bloque.titulo}</caption>
              <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
                <tr>
                  {bloque.columnas.map((columna) => (
                    <th scope="col" key={columna} className="px-5 py-3 font-semibold">
                      {columna}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bloque.filas.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-ink-muted">
                      {bloque.vacio}
                    </td>
                  </tr>
                ) : (
                  bloque.filas.map((fila, indice) => (
                    <tr key={`${bloque.titulo}-${indice}`} className="border-t border-line">
                      {fila.map((celda, columna) => (
                        <td key={columna} className="px-5 py-3 text-ink-muted">
                          {celda}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ))}
      </div>
              </>
            ),
          },
        ]
      } />
    </section>
  );
}
