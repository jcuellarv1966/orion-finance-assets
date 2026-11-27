import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { TrendingUp, Users, Wallet } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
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
    imagen: "/images/cumplimiento-orion.jpg",
    alt: "Equipo revisando documentos de cumplimiento",
  },
  {
    href: "/intranet/operaciones",
    titulo: "Operaciones",
    detalle: "Posiciones, órdenes y conciliación diaria (WF-14).",
    imagen: "/images/cartera-orion.jpg",
    alt: "Panel de análisis operativo en una pantalla",
  },
  {
    href: "/intranet/documentos",
    titulo: "Gestor documental",
    detalle: "Versiones, actas, matriz RACI e inventario (P-01 a P-04).",
    imagen: "/images/documentos-orion.jpg",
    alt: "Documentos financieros y calculadora sobre una mesa",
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
        <StatCard
          label="Clientes"
          value={String(kpis.clientes)}
          icon={<Users size={22} strokeWidth={1.75} />}
        />
        <StatCard
          label="AUM consolidado"
          value={formatearMoneda(kpis.aum)}
          icon={<Wallet size={22} strokeWidth={1.75} />}
        />
        <StatCard
          label="TWR medio"
          value={formatearPorcentaje(kpis.twr)}
          icon={<TrendingUp size={22} strokeWidth={1.75} />}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {accesos.map((acceso) => (
          <Link
            key={acceso.href}
            href={acceso.href}
            className="tarjeta-suave overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-raised)] focus-visible:outline-2 focus-visible:outline-orion"
          >
            <div className="relative h-28 overflow-hidden">
              <Image
                src={acceso.imagen}
                alt={acceso.alt}
                fill
                sizes="(max-width: 640px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
            <div className="p-5">
              <h2 className="text-sm font-bold text-orion">{acceso.titulo}</h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">{acceso.detalle}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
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
