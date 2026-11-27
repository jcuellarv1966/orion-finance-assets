"use client";

/** S12 · Error boundary de segmento. Next 16 exige Client Component. */
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="contenido-principal"
      role="alert"
      className="mx-auto flex min-h-[60vh] w-full max-w-2xl items-center px-6 py-12"
    >
      <div className="w-full tarjeta-suave rounded-[var(--radius-card)] border border-line bg-white p-8 shadow-[var(--shadow-card)]">
        <span
          aria-hidden="true"
          className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-700"
        >
          <AlertTriangle size={24} strokeWidth={1.75} />
        </span>
        <h1 className="text-2xl font-bold text-orion-dark">
          No pudimos cargar esta sección
        </h1>
        <p className="mt-2 text-ink-muted">
          Ocurrió un problema inesperado. Puedes intentar de nuevo; si vuelve a
          fallar, contacta a administración con el código de referencia.
        </p>
        {error.digest ? (
          <p className="mt-2 text-sm text-ink-muted">
            Referencia: <code className="font-mono">{error.digest}</code>
          </p>
        ) : null}
        <div className="mt-6">
          <Button onClick={retry} icon={<RotateCcw size={18} />}>
            Reintentar
          </Button>
        </div>
      </div>
    </main>
  );
}
