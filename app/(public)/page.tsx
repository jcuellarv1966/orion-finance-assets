import Image from "next/image";
import Link from "next/link";
import { BookOpen, CalendarDays, Landmark } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { leerPagina } from "@/lib/content/pages";

export const dynamic = "force-dynamic";

const SECCIONES = [
  {
    href: "/institucional",
    titulo: "Institucional",
    texto: "Quiénes somos, objeto social y sede en Nuevo Chimbote.",
    imagen: "/images/institucional-orion.jpg",
    alt: "Oficina institucional luminosa y minimalista",
    icon: <Landmark size={22} strokeWidth={1.75} />,
  },
  {
    href: "/educacion",
    titulo: "Educación",
    texto: "Material revisado sobre mercados, ahorro y glosario financiero.",
    imagen: "/images/educacion-orion.jpg",
    alt: "Libros y materiales de estudio sobre una mesa",
    icon: <BookOpen size={22} strokeWidth={1.75} />,
  },
  {
    href: "/seminarios",
    titulo: "Seminarios",
    texto: "Agenda educativa con inscripción y cupos declarados.",
    imagen: "/images/seminarios-orion.jpg",
    alt: "Público asistiendo a una charla educativa",
    icon: <CalendarDays size={22} strokeWidth={1.75} />,
  },
];

/** S3-02 · Portada institucional alimentada por content.vw_public_pages.
 *  S13 · Hero con imagen local, CTA con iconos y grid md/xl. */
export default async function InicioPage() {
  const pagina = await leerPagina("inicio");

  return (
    <section className="space-y-12 md:space-y-16">
      <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-semibold tracking-[0.2em] text-orion uppercase">
            Web pública · ORIÓN
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-orion-dark sm:text-5xl">
            {pagina?.title ?? "ORIÓN · Gestión de Inversiones y Patrimonio"}
          </h1>
          <p className="text-base leading-7 text-ink-muted md:text-lg">
            {pagina?.body ??
              "Gestión profesional de inversiones con disciplina, transparencia y visión de largo plazo."}
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-sm">
            <Link
              href="/seminarios"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-orion px-5 py-2.5 font-semibold text-white transition-colors hover:bg-orion-dark"
            >
              <CalendarDays size={18} aria-hidden="true" />
              Ver seminarios
            </Link>
            <Link
              href="/educacion"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] border border-line bg-white px-5 py-2.5 font-semibold text-orion transition-colors hover:border-orion hover:bg-orion-soft"
            >
              <BookOpen size={18} aria-hidden="true" />
              Biblioteca educativa
            </Link>
          </div>
        </div>

        <div className="relative order-first h-56 overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)] sm:h-72 md:order-last md:h-80 lg:h-96">
          <Image
            src="/images/hero-orion.jpg"
            alt="Edificios de oficinas que representan la gestión institucional de inversiones de ORIÓN en Nuevo Chimbote"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 45vw"
            className="object-cover"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 xl:gap-6">
        {SECCIONES.map((seccion) => (
          <Link
            key={seccion.href}
            href={seccion.href}
            className="rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orion"
          >
            <Card interactive padded={false} className="h-full overflow-hidden">
              <div className="relative h-28 overflow-hidden">
                <Image
                  src={seccion.imagen}
                  alt={seccion.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover"
                />
              </div>
              <div className="p-5">
                <span
                  aria-hidden="true"
                  className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-orion-soft text-orion"
                >
                  {seccion.icon}
                </span>
                <h2 className="text-lg font-semibold text-orion-dark">
                  {seccion.titulo}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ink-muted">
                  {seccion.texto}
                </p>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <p className="tarjeta-suave rounded-xl border border-line bg-white px-5 py-4 text-sm leading-6 text-ink-muted">
        Este sitio tiene fines informativos. No realiza captación pública ni pagos en línea.
        El acceso a carteras y documentos se ofrece únicamente en la zona autenticada.
      </p>
    </section>
  );
}
