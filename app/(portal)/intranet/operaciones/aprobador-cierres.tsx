"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";

export type CierrePendiente = { id: string; period: string };

export default function AprobadorCierres({ cierres }: { cierres: CierrePendiente[] }) {
  const router = useRouter();
  const [estado, setEstado] = useState<{ ok: boolean; mensaje: string } | null>(null);
  const [procesando, setProcesando] = useState<string | null>(null);

  async function aprobar(id: string) {
    setProcesando(id);
    setEstado(null);
    try {
      const respuesta = await fetch(
        `/api/intranet/reportes/${encodeURIComponent(id)}/aprobar`,
        { method: "POST" },
      );
      const datos = (await respuesta.json()) as { ok?: boolean; message?: string };
      if (!respuesta.ok || !datos.ok) {
        throw new Error(datos.message ?? "No se pudo aprobar.");
      }
      setEstado({ ok: true, mensaje: "Cierre aprobado y disponible para el cliente." });
      router.refresh();
    } catch (error) {
      setEstado({
        ok: false,
        mensaje: error instanceof Error ? error.message : "No se pudo aprobar.",
      });
    } finally {
      setProcesando(null);
    }
  }

  return (
    <div className="tarjeta-suave rounded-xl border border-line bg-white p-5">
      <h2 className="text-sm font-bold text-orion-dark">Cierres pendientes de aprobación (UC-06)</h2>
      <p className="mt-1 text-xs text-ink-muted">
        Solo los cierres aprobados aparecen en la extranet del cliente. La aprobación exige
        rol interno y <span className="font-semibold">aal2</span>, y se registra en auditoría.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
            <caption className="sr-only">Cierres pendientes de aprobación</caption>
          <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Periodo</th>
              <th scope="col" className="px-4 py-3 font-semibold">Acción</th>
            </tr>
          </thead>
          <tbody>
            {cierres.length === 0 ? (
              <tr>
                <td colSpan={2} className="px-4 py-6 text-center text-ink-muted">
                  No hay cierres pendientes.
                </td>
              </tr>
            ) : (
              cierres.map((cierre) => (
                <tr key={cierre.id} className="border-t border-line">
                  <td className="px-4 py-3">{cierre.period.slice(0, 10)}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={procesando !== null}
                      onClick={() => void aprobar(cierre.id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-orion px-3 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      <Check size={15} aria-hidden="true" />
                      {procesando === cierre.id ? "Aprobando…" : "Aprobar"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {estado && (
        <p
          role={estado.ok ? "status" : "alert"}
          aria-live="polite"
          className={`mt-3 rounded-lg p-3 text-sm ${
            estado.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
          }`}
        >
          {estado.mensaje}
        </p>
      )}
    </div>
  );
}
