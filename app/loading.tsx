/** S12 · Estado de carga global con Suspense. */
export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto w-full max-w-6xl px-6 py-12"
    >
      <span className="sr-only">Cargando contenido…</span>
      <div className="animate-pulse space-y-6" aria-hidden="true">
        <div className="h-4 w-32 rounded bg-line" />
        <div className="h-10 w-2/3 rounded bg-line" />
        <div className="h-20 w-full rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-card)]" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-28 rounded-[var(--radius-card)] bg-white" />
          <div className="h-28 rounded-[var(--radius-card)] bg-white" />
          <div className="h-28 rounded-[var(--radius-card)] bg-white" />
        </div>
      </div>
    </div>
  );
}
