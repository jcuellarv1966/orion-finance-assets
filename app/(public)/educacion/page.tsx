import type { Metadata } from "next";
import Image from "next/image";
import { Biblioteca } from "./biblioteca";

export const metadata: Metadata = { title: "Educación" };

/** La CSP con nonce por petición requiere render en servidor; una página
 *  prerenderizada no puede recibir el nonce y sus scripts serían bloqueados. */
export const dynamic = "force-dynamic";

/** S3-04 · Biblioteca educativa pública (FR-W02). S16 · cabecera con imagen libre. */
export default function EducacionPage() {
  return (
    <section className="space-y-10 md:space-y-12">
      <header className="grid gap-6 md:grid-cols-[minmax(0,1fr)_280px] md:items-center">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold tracking-[0.2em] text-orion uppercase">
            Educación financiera
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-orion-dark sm:text-4xl">
            Aprende antes de invertir
          </h1>
          <p className="text-base leading-7 text-ink-muted md:text-lg">
            Publicamos material sobre mercados, ahorro y glosario financiero. Solo
            contenido revisado; sin recomendaciones de inversión.
          </p>
        </div>
        <div className="relative h-40 overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)] md:h-44">
          <Image
            src="/images/educacion-orion.jpg"
            alt="Materiales de estudio y libros sobre la mesa"
            fill
            sizes="(max-width: 768px) 100vw, 280px"
            className="object-cover"
          />
        </div>
      </header>
      <Biblioteca />
    </section>
  );
}
