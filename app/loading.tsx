/** S12 · Estado de carga global con Suspense. S15 usa Skeleton compartido. */
import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto w-full max-w-6xl px-6 py-12"
    >
      <span className="sr-only">Cargando contenido…</span>
      <div className="space-y-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-20 w-full rounded-[var(--radius-card)]" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-[var(--radius-card)]" />
          <Skeleton className="h-28 rounded-[var(--radius-card)]" />
          <Skeleton className="h-28 rounded-[var(--radius-card)]" />
        </div>
      </div>
    </div>
  );
}
