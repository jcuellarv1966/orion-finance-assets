import type { Metadata } from "next";
import { leerPagina } from "@/lib/content/pages";

export const metadata: Metadata = { title: "Legal" };
export const dynamic = "force-dynamic";

const SECCIONES = [
  { slug: "legal/aviso", id: "aviso", titulo: "Aviso legal" },
  { slug: "legal/privacidad", id: "privacidad", titulo: "Política de privacidad" },
  { slug: "legal/reclamaciones", id: "reclamaciones", titulo: "Libro de reclamaciones" },
];

/** S3-09 · Textos normativos con versión y fecha desde content.pages. */
export default async function LegalPage() {
  const paginas = await Promise.all(SECCIONES.map((s) => leerPagina(s.slug)));

  return (
    <section className="space-y-10">
      <header className="max-w-3xl space-y-4">
        <p className="text-xs font-semibold tracking-[0.2em] text-orion uppercase">Legal</p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark sm:text-4xl">
          Aviso, privacidad y reclamaciones
        </h1>
        <p className="text-sm text-ink-muted">
          Versión vigente: 24 de noviembre de 2026. Control de versión gestionado
          en la base de datos.
        </p>
      </header>

      <div className="space-y-6">
        {SECCIONES.map((seccion, indice) => (
          <article
            key={seccion.id}
            id={seccion.id}
            className="scroll-mt-8 rounded-2xl border border-line bg-white p-6"
          >
            <h2 className="text-lg font-semibold text-orion-dark">
              {paginas[indice]?.title ?? seccion.titulo}
            </h2>
            <p className="mt-3 text-sm leading-7 text-ink-muted">
              {paginas[indice]?.body ??
                "Texto normativo pendiente de publicación en la base de datos."}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
