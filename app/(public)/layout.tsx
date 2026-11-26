import Link from "next/link";

const NAVEGACION = [
  { href: "/", label: "Inicio" },
  { href: "/institucional", label: "Institucional" },
  { href: "/educacion", label: "Educación" },
  { href: "/seminarios", label: "Seminarios" },
  { href: "/legal", label: "Legal" },
];

/** S3-01 · Layout propio del grupo (public). Las zonas (auth) y (portal)
 *  mantienen sus propias cabeceras; el layout raíz solo aporta html/body. */
export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link href="/" className="flex items-baseline gap-3">
            <span className="text-lg font-bold tracking-[0.2em] text-orion">
              ORIÓN
            </span>
            <span className="hidden text-xs text-ink-muted sm:inline">
              Gestión de Inversiones y Patrimonio
            </span>
          </Link>
          <nav aria-label="Navegación principal" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {NAVEGACION.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="text-xs font-medium text-ink-muted transition-colors hover:text-orion"
              >
                {label}
              </Link>
            ))}
            <Link
              href="/login"
              className="text-xs font-semibold text-orion underline underline-offset-4"
            >
              Acceso clientes
            </Link>
          </nav>
        </div>
      </header>

      <main id="contenido-principal" className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        {children}
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-ink-muted">
          <p>ORIÓN · Nuevo Chimbote, Perú · Contenido de uso informativo.</p>
          <nav aria-label="Enlaces legales" className="flex flex-wrap gap-4">
            <Link href="/legal#aviso" className="hover:text-orion">Aviso legal</Link>
            <Link href="/legal#privacidad" className="hover:text-orion">Privacidad</Link>
            <Link href="/legal#reclamaciones" className="hover:text-orion">Reclamaciones</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
