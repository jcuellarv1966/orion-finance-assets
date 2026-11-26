import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getVerifiedClaims } from "@/lib/auth/claims";
import { PortalBreadcrumbs } from "@/components/layout/PortalBreadcrumbs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function PortalLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Defensa en profundidad: además del proxy, cada render verifica el JWT.
  const claims = await getVerifiedClaims();
  if (!claims) redirect("/login?next=/portal");
  if (claims.aal !== "aal2") redirect("/mfa?next=/portal");

  return (
    <main
      id="contenido-principal"
      className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 md:px-6 xl:px-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold tracking-[0.2em] text-orion">ORIÓN</span>
          <span className="h-4 w-px bg-line" />
          <span className="text-xs text-ink-muted">Zona autenticada · aal2</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-surface px-3 py-1 text-[11px] font-medium text-orion">
            {claims.role ?? "sin rol"}
          </span>
          <span className="hidden text-xs text-ink-muted sm:inline">{claims.email}</span>
          <Link
            href="/auth/logout"
            className="text-xs font-semibold text-orion underline underline-offset-4"
          >
            Cerrar sesión
          </Link>
        </div>
      </div>
      <PortalBreadcrumbs />
      {children}
    </main>
  );
}
