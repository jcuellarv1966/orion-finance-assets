import Link from "next/link";
import { leerPagina } from "@/lib/content/pages";

export const dynamic = "force-dynamic";

const SECCIONES = [
  {
    href: "/institucional",
    titulo: "Institucional",
    texto: "Quiénes somos, objeto social y sede en Nuevo Chimbote.",
  },
  {
    href: "/educacion",
    titulo: "Educación",
    texto: "Material revisado sobre mercados, ahorro y glosario financiero.",
  },
  {
    href: "/seminarios",
    titulo: "Seminarios",
    texto: "Agenda educativa con inscripción y cupos declarados.",
  },
];

/** S3-02 · Portada institucional alimentada por content.vw_public_pages. */
export default async function InicioPage() {
  const pagina = await leerPagina("inicio");

  return (
    <section className="space-y-12">
      <div className="max-w-3xl space-y-5">
        <p className="text-xs font-semibold tracking-[0.2em] text-orion uppercase">
          Web pública · ORIÓN
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-orion-dark sm:text-5xl">
          {pagina?.title ?? "ORIÓN · Gestión de Inversiones y Patrimonio"}
        </h1>
        <p className="text-base leading-7 text-ink-muted">
          {pagina?.body ??
            "Gestión profesional de inversiones con disciplina, transparencia y visión de largo plazo."}
        </p>
        <div className="flex flex-wrap gap-4 pt-2 text-sm">
          <Link
            href="/seminarios"
            className="rounded-lg bg-orion px-5 py-2.5 font-semibold text-white hover:bg-orion-dark"
          >
            Ver seminarios
          </Link>
          <Link
            href="/educacion"
            className="rounded-lg border border-line bg-white px-5 py-2.5 font-semibold text-orion hover:border-orion"
          >
            Biblioteca educativa
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {SECCIONES.map((seccion) => (
          <Link
            key={seccion.href}
            href={seccion.href}
            className="rounded-2xl border border-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
          >
            <h2 className="text-lg font-semibold text-orion-dark">{seccion.titulo}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{seccion.texto}</p>
          </Link>
        ))}
      </div>

      <p className="rounded-xl border border-line bg-white px-5 py-4 text-xs leading-6 text-ink-muted">
        Este sitio tiene fines informativos. No realiza captación pública ni pagos en línea.
        El acceso a carteras y documentos se ofrece únicamente en la zona autenticada.
      </p>
    </section>
  );
}
