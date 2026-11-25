import type { Metadata } from "next";
import { Biblioteca } from "./biblioteca";

export const metadata: Metadata = { title: "Educación" };

/** S3-04 · Biblioteca educativa pública (FR-W02). */
export default function EducacionPage() {
  return (
    <section className="space-y-10">
      <header className="max-w-3xl space-y-4">
        <p className="text-xs font-semibold tracking-[0.2em] text-orion uppercase">
          Educación financiera
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark sm:text-4xl">
          Aprende antes de invertir
        </h1>
        <p className="text-base leading-7 text-ink-muted">
          Publicamos material sobre mercados, ahorro y glosario financiero. Solo
          contenido revisado; sin recomendaciones de inversión.
        </p>
      </header>
      <Biblioteca />
    </section>
  );
}
