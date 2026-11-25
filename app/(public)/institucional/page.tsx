import type { Metadata } from "next";
import { leerPagina } from "@/lib/content/pages";

export const metadata: Metadata = { title: "Institucional" };
export const dynamic = "force-dynamic";

/** S3-03 · Página institucional desde contenido publicado. */
export default async function InstitucionalPage() {
  const pagina = await leerPagina("institucional");

  return (
    <section className="space-y-10">
      <header className="max-w-3xl space-y-4">
        <p className="text-xs font-semibold tracking-[0.2em] text-orion uppercase">
          Institucional
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark sm:text-4xl">
          {pagina?.title ?? "Institucional"}
        </h1>
        <p className="text-base leading-7 text-ink-muted">
          {pagina?.body ??
            "Gestión profesional de carteras y acompañamiento patrimonial con cumplimiento normativo."}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-sm font-semibold tracking-wide text-orion uppercase">
            Objeto social
          </h2>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            Administración de inversiones y patrimonio con criterios de riesgo
            verificables y reporte periódico a los clientes.
          </p>
        </article>
        <article className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-sm font-semibold tracking-wide text-orion uppercase">
            Sede
          </h2>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            Nuevo Chimbote, Perú. Atención a clientes y visitas por cita previa.
          </p>
        </article>
      </div>

      <p className="text-xs leading-6 text-ink-muted">
        La información de esta sección es institucional y no constituye una oferta
        de inversión ni una recomendación personalizada.
      </p>
    </section>
  );
}
