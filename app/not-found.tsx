import Link from "next/link";
import { Home, SearchX } from "lucide-react";

/** S12 · Página 404 con orientación clara de vuelta al inicio. */
export default function NotFound() {
  return (
    <main
      id="contenido-principal"
      className="mx-auto flex min-h-[60vh] w-full max-w-2xl items-center px-6 py-12"
    >
      <div className="w-full tarjeta-suave rounded-[var(--radius-card)] border border-line bg-white p-8 text-center shadow-[var(--shadow-card)]">
        <span
          aria-hidden="true"
          className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-orion-soft text-orion"
        >
          <SearchX size={24} strokeWidth={1.75} />
        </span>
        <h1 className="text-2xl font-bold text-orion-dark">
          No encontramos la página
        </h1>
        <p className="mt-2 text-ink-muted">
          La dirección solicitada no existe o fue movida. Puedes volver al
          inicio para continuar.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-orion px-5 py-2.5 font-semibold text-white transition-colors hover:bg-orion-dark"
        >
          <Home aria-hidden="true" size={18} strokeWidth={1.75} />
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
