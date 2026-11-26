import Link from "next/link";

/** S13 · Footer público consistente con enlaces legales de ≥24 px (UX-12). */
const LEGALES = [
  { href: "/legal#aviso", label: "Aviso legal" },
  { href: "/legal#privacidad", label: "Privacidad" },
  { href: "/legal#reclamaciones", label: "Reclamaciones" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between md:px-6 xl:max-w-7xl xl:px-8">
        <p>ORIÓN · Nuevo Chimbote, Perú · Contenido de uso informativo.</p>
        <nav aria-label="Enlaces legales" className="flex flex-wrap gap-2">
          {LEGALES.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm transition-colors hover:bg-orion-soft hover:text-orion"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
