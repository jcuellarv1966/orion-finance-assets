import Link from "next/link";
import { MainNav } from "@/components/layout/MainNav";
import { SiteFooter } from "@/components/layout/SiteFooter";

/** S3-01 · Layout propio del grupo (public). S13 añade menú móvil, estado
 *  activo, footer consistente y breakpoints md/xl. */
export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-6 xl:max-w-7xl xl:px-8">
          <Link href="/" className="flex items-baseline gap-3">
            <span className="text-lg font-bold tracking-[0.2em] text-orion">
              ORIÓN
            </span>
            <span className="hidden text-sm text-ink-muted sm:inline">
              Gestión de Inversiones y Patrimonio
            </span>
          </Link>
          <MainNav />
        </div>
      </header>

      <main
        id="contenido-principal"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 md:py-12 xl:max-w-7xl xl:px-8"
      >
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
