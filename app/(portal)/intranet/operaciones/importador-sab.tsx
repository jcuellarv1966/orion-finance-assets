"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Upload } from "lucide-react";

type Estado = { tipo: "ok" | "error"; mensaje: string };

export default function ImportadorSab({ sinExtracto }: { sinExtracto: boolean }) {
  const router = useRouter();
  const referencia = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function importar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!archivo) return;
    setEnviando(true);
    setEstado(null);
    try {
      const datos = new FormData();
      datos.set("file", archivo);
      const respuesta = await fetch("/api/intranet/sab/importar", { method: "POST", body: datos });
      const resultado = (await respuesta.json()) as {
        ok?: boolean;
        message?: string;
        procesadas?: number;
        errores?: string[];
      };
      if (!respuesta.ok || !resultado.ok) {
        throw new Error(resultado.message ?? "No se pudo importar.");
      }
      setEstado({
        tipo: resultado.errores && resultado.errores.length > 0 ? "error" : "ok",
        mensaje: `${resultado.procesadas ?? 0} filas importadas${
          resultado.errores?.length ? ` · ${resultado.errores.length} filas con error` : ""
        }.`,
      });
      setArchivo(null);
      if (referencia.current) referencia.current.value = "";
      router.refresh();
    } catch (error) {
      setEstado({
        tipo: "error",
        mensaje: error instanceof Error ? error.message : "No se pudo importar.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="tarjeta-suave rounded-xl border border-line bg-white p-5">
      <h2 className="text-sm font-bold text-orion-dark">Importar extracto SAB (UC-09)</h2>
      <p className="mt-1 text-xs text-ink-muted">
        {sinExtracto
          ? "Aún no hay extracto importado: la conciliación muestra el AUM del PMS como diferencia."
          : "El extracto se aplica con upsert por cliente, instrumento y fecha; repetirlo no duplica filas."}
        <br />
        Cabecera: <span className="font-mono">client_code,instrument,market_value,captured_at[,quantity]</span>.
      </p>
      <form onSubmit={importar} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1 space-y-1">
          <label htmlFor="sab-csv" className="text-xs font-semibold text-ink-muted">
            Archivo CSV (máx. 5 MB)
          </label>
          <input
            ref={referencia}
            id="sab-csv"
            type="file"
            accept=".csv,text/csv"
            required
            onChange={(evento) => setArchivo(evento.target.files?.[0] ?? null)}
            className="block w-full text-xs text-ink-muted file:mr-3 file:rounded-lg file:border-0 file:bg-orion file:px-4 file:py-2 file:text-white"
          />
        </div>
        <button
          type="submit"
          disabled={enviando || !archivo}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-orion px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Upload size={16} aria-hidden="true" />
          {enviando ? "Importando…" : "Importar"}
        </button>
      </form>
      {estado && (
        <p
          role={estado.tipo === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`mt-4 rounded-lg p-3 text-sm ${
            estado.tipo === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {estado.mensaje}
        </p>
      )}
    </div>
  );
}
