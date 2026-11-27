import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FileText, TrendingUp, Wallet } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { getVerifiedClaims } from "@/lib/auth/claims";
import { formatearMoneda, formatearPorcentaje } from "@/lib/domain/intranet";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mi espacio" };
export const dynamic = "force-dynamic";

const accesos = [
  { href: "/extranet/cartera", titulo: "Mi cartera", detalle: "Posiciones, AUM y rendimiento (UC-05).", imagen: "/images/cartera-orion.jpg", alt: "Panel de análisis de cartera" },
  { href: "/extranet/estados", titulo: "Estados de cuenta", detalle: "Reportes mensuales aprobados (UC-06).", imagen: "/images/documentos-orion.jpg", alt: "Documentos de estados de cuenta" },
  { href: "/extranet/documentos", titulo: "Mis documentos", detalle: "Versiones disponibles para descarga.", imagen: "/images/soporte-orion.jpg", alt: "Equipo de trabajo apoyando a un cliente" },
];

export default async function ExtranetPage() {
  const claims = await getVerifiedClaims();
  const supabase = await createClient();
  const [{ data: clientes }, { data: resumen }, { data: estados }, { data: documentos }] =
    await Promise.all([
      supabase.schema("app").from("clients").select("id,code,legal_name").limit(5),
      supabase.schema("app").from("vw_client_summary").select("aum,twr").limit(5),
      supabase.schema("app").from("account_statements").select("id,status").eq("status", "approved").limit(50),
      supabase.schema("app").from("documents").select("id,kind,version").limit(50),
    ]);

  const aum = (resumen ?? []).reduce((total, fila) => total + Number(fila.aum ?? 0), 0);
  const twr = resumen?.length
    ? (resumen ?? []).reduce((total, fila) => total + Number(fila.twr ?? 0), 0) / resumen.length
    : 0;

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-18 · Extranet del cliente
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          Hola{claims?.email ? `, ${claims.email}` : ""}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Consulta únicamente la información de tu titularidad. Cada consulta está protegida
          por RLS sobre <span className="font-mono">client_id</span> y por sesión con MFA.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="AUM propio"
          value={formatearMoneda(aum)}
          icon={<Wallet size={22} strokeWidth={1.75} />}
        />
        <StatCard
          label="Rentabilidad (TWR)"
          value={formatearPorcentaje(twr)}
          icon={<TrendingUp size={22} strokeWidth={1.75} />}
        />
        <StatCard
          label="Estados disponibles"
          value={String(estados?.length ?? 0)}
          hint={`${documentos?.length ?? 0} documentos a tu disposición`}
          icon={<FileText size={22} strokeWidth={1.75} />}
        />
      </div>

      {clientes?.length === 0 && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          Tu usuario aún no tiene un cliente asociado. Contacta con administración si esperas
          ver información de cartera.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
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

      <p className="text-xs text-ink-muted">
        ORIÓN no solicita datos patrimoniales por correo ni realiza captación pública. Los
        pagarés se liquidan por transferencia bancaria fuera de la plataforma.
      </p>
    </section>
  );
}
