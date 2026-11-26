import type { Metadata } from "next";
import { Scale } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { leerPagina } from "@/lib/content/pages";

export const metadata: Metadata = { title: "Legal" };
export const dynamic = "force-dynamic";

const SECCIONES = [
  { slug: "legal/aviso", id: "aviso", titulo: "Aviso legal" },
  { slug: "legal/privacidad", id: "privacidad", titulo: "Política de privacidad" },
  { slug: "legal/reclamaciones", id: "reclamaciones", titulo: "Libro de reclamaciones" },
];

/** S3-09 · Textos normativos con versión y fecha desde content.pages.
 *  S14 · tabla de contenidos lateral en PC y tarjetas legibles. */
export default async function LegalPage() {
  const paginas = await Promise.all(SECCIONES.map((s) => leerPagina(s.slug)));

  return (
    <section className="space-y-10 md:space-y-12">
      <header className="max-w-3xl space-y-4">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-orion uppercase">
          <Scale size={16} aria-hidden="true" />
          Legal
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark sm:text-4xl">
          Aviso, privacidad y reclamaciones
        </h1>
        <p className="text-sm text-ink-muted md:text-base">
          Versión vigente: 24 de noviembre de 2026. Control de versión gestionado
          en la base de datos.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-6">
          {SECCIONES.map((seccion, indice) => (
            <Card
              key={seccion.id}
              id={seccion.id}
              className="scroll-mt-8"
            >
              <h2 className="text-lg font-semibold text-orion-dark">
                {paginas[indice]?.title ?? seccion.titulo}
              </h2>
              <p className="mt-3 text-base leading-7 text-ink-muted">
                {paginas[indice]?.body ??
                  "Texto normativo pendiente de publicación en la base de datos."}
              </p>
            </Card>
          ))}
        </div>

        <aside aria-label="Tabla de contenidos" className="hidden lg:block">
          <Card className="sticky top-6 space-y-2 p-4">
            <p className="text-sm font-semibold text-orion-dark">En esta página</p>
            <nav aria-label="Secciones legales">
              <ul className="space-y-1">
                {SECCIONES.map((seccion) => (
                  <li key={seccion.id}>
                    <a
                      href={`#${seccion.id}`}
                      className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-ink-muted transition-colors hover:bg-orion-soft hover:text-orion"
                    >
                      {seccion.titulo}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </Card>
        </aside>
      </div>
    </section>
  );
}
