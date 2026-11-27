import type { Metadata } from "next";
import { Building2, MapPin, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { leerPagina } from "@/lib/content/pages";

export const metadata: Metadata = { title: "Institucional" };
export const dynamic = "force-dynamic";

/** S3-03 · Página institucional desde contenido publicado.
 *  S14 · tarjetas con iconos, jerarquía clara y tipografía legible. */
export default async function InstitucionalPage() {
  const pagina = await leerPagina("institucional");

  return (
    <section className="space-y-10 md:space-y-12">
      <header className="max-w-3xl space-y-4">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-orion uppercase">
          <Building2 size={16} aria-hidden="true" />
          Institucional
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark sm:text-4xl">
          {pagina?.title ?? "Institucional"}
        </h1>
        <p className="text-base leading-7 text-ink-muted md:text-lg">
          {pagina?.body ??
            "Gestión profesional de carteras y acompañamiento patrimonial con cumplimiento normativo."}
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2 xl:gap-6">
        <Card>
          <span
            aria-hidden="true"
            className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-orion-soft text-orion"
          >
            <ShieldCheck size={22} strokeWidth={1.75} />
          </span>
          <h2 className="text-sm font-semibold tracking-wide text-orion uppercase">
            Objeto social
          </h2>
          <p className="mt-3 text-base leading-7 text-ink-muted">
            Administración de inversiones y patrimonio con criterios de riesgo
            verificables y reporte periódico a los clientes.
          </p>
        </Card>
        <Card>
          <span
            aria-hidden="true"
            className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-orion-soft text-orion"
          >
            <MapPin size={22} strokeWidth={1.75} />
          </span>
          <h2 className="text-sm font-semibold tracking-wide text-orion uppercase">
            Sede
          </h2>
          <p className="mt-3 text-base leading-7 text-ink-muted">
            Nuevo Chimbote, Perú. Atención a clientes y visitas por cita previa.
          </p>
        </Card>
      </div>

      <p className="tarjeta-suave rounded-xl border border-line bg-white px-5 py-4 text-sm leading-6 text-ink-muted">
        La información de esta sección es institucional y no constituye una oferta
        de inversión ni una recomendación personalizada.
      </p>
    </section>
  );
}
