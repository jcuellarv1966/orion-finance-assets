import type { Metadata } from "next";
import Link from "next/link";

// Zonas de acceso nunca indexables, aunque el sitio público sí lo esté.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main id="contenido-principal" className="flex min-h-[70vh] items-center justify-center py-6">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="text-2xl font-bold tracking-[0.25em] text-orion"
          >
            ORIÓN
          </Link>
          <p className="mt-2 text-xs tracking-[0.12em] text-ink-muted uppercase">
            Gestión de Inversiones y Patrimonio
          </p>
        </div>
        <div className="tarjeta-suave rounded-2xl border border-line bg-white p-8 shadow-sm">
          {children}
        </div>
        <p className="mt-6 text-center text-[11px] leading-5 text-ink-muted">
          Acceso privado. Verificación en dos pasos obligatoria. Sin captación
          pública ni pagos en línea.
        </p>
      </div>
    </main>
  );
}
