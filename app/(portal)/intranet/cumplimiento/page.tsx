import type { Metadata } from "next";
import {
  patrimonioSuficientePagare,
  type ClienteOpcion,
  type ExpedienteKyc,
} from "@/lib/domain/kyc";
import { createClient } from "@/lib/supabase/server";
import GestorKyc from "./gestor-kyc";

export const metadata: Metadata = { title: "Cumplimiento · KYC" };
export const dynamic = "force-dynamic";

export default async function CumplimientoPage() {
  const supabase = await createClient();
  const [{ data: expedientes, error: errorKyc }, { data: clientes, error: errorClientes }] =
    await Promise.all([
      supabase
        .schema("app")
        .from("vw_pending_kyc")
        .select("kyc_id,client_id,code,legal_name,status,dj_patrimony,gafi_checked,ofac_checked,created_at")
        .order("created_at", { ascending: true })
        .limit(100),
      supabase
        .schema("app")
        .from("clients")
        .select("id,code,legal_name,kyc_status")
        .order("legal_name", { ascending: true })
        .limit(200),
    ]);

  const filas = (expedientes ?? []) as ExpedienteKyc[];
  const opciones = (clientes ?? []) as ClienteOpcion[];
  const sinAcceso = Boolean(errorKyc || errorClientes);
  const conListas = filas.filter((fila) => fila.gafi_checked && fila.ofac_checked).length;
  const patrimonioTotal = filas.reduce(
    (total, fila) => total + Number(fila.dj_patrimony ?? 0),
    0,
  );
  const listosParaPagare = filas.filter((fila) =>
    patrimonioSuficientePagare(fila.dj_patrimony),
  ).length;

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-15 · Cumplimiento / P-02
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          Alta y aprobación de KYC
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Expedientes pendientes con DJ patrimonio y verificación GAFI/OFAC. La aprobación
          exige <span className="font-semibold text-orion">aal2</span>, listas verificadas, DJ
          vigente (30 días) y un aprobador distinto de quien cargó el expediente.
        </p>
      </div>

      {sinAcceso && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          No se pudieron cargar todos los datos. Las consultas respetan RLS y requieren rol interno.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Expedientes pendientes", String(filas.length)],
          ["Con GAFI y OFAC", String(conListas)],
          ["DJ ≥ S/ 500,000", String(listosParaPagare)],
        ].map(([titulo, detalle]) => (
          <article key={titulo} className="tarjeta-suave rounded-xl border border-line bg-white p-5">
            <h2 className="text-xs font-bold tracking-wide text-orion uppercase">{titulo}</h2>
            <p className="mt-2 text-2xl font-semibold text-orion-dark">{detalle}</p>
          </article>
        ))}
      </div>

      <GestorKyc
        clientes={opciones}
        expedientes={filas}
        patrimonioTotal={patrimonioTotal}
        sinAcceso={sinAcceso}
      />

      <p className="text-xs leading-5 text-ink-muted">
        Supabase es la fuente de verdad. Los cambios se registran en audit_log con
        correlation_id. El patrimonio declarado no habilita pagarés por sí solo: la liquidación
        es bancaria y no existe botón de pago en la plataforma.
      </p>
    </section>
  );
}
