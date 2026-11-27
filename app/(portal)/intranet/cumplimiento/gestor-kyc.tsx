"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Check, FilePlus2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  djVigente,
  etiquetaEstadoKyc,
  patrimonioSuficientePagare,
  type ClienteOpcion,
  type ExpedienteKyc,
} from "@/lib/domain/kyc";

type Estado = { tipo: "ok" | "error"; mensaje: string };

export default function GestorKyc({
  clientes,
  expedientes,
  patrimonioTotal,
  sinAcceso,
}: {
  clientes: ClienteOpcion[];
  expedientes: ExpedienteKyc[];
  patrimonioTotal: number;
  sinAcceso: boolean;
}) {
  const router = useRouter();
  const archivoRef = useRef<HTMLInputElement>(null);
  const [clienteId, setClienteId] = useState(clientes[0]?.id ?? "");
  const [patrimonio, setPatrimonio] = useState("");
  const [fecha, setFecha] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [listas, setListas] = useState<Record<string, { gafi: boolean; ofac: boolean }>>({});
  const [razones, setRazones] = useState<Record<string, string>>({});
  const [revision, setRevision] = useState<{ id: string; accion: "approve" | "reject" } | null>(null);

  const expedienteEnRevision = expedientes.find((e) => e.kyc_id === revision?.id);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando("alta");
    setEstado(null);

    try {
      const datos = new FormData();
      datos.set("clientId", clienteId);
      datos.set("djPatrimonio", patrimonio);
      datos.set("djDate", fecha);
      if (archivo) datos.set("file", archivo);

      const respuesta = await fetch("/api/intranet/kyc", { method: "POST", body: datos });
      const resultado = (await respuesta.json()) as { ok?: boolean; message?: string };
      if (!respuesta.ok || !resultado.ok) {
        throw new Error(resultado.message ?? "No se pudo crear el expediente.");
      }
      setEstado({ tipo: "ok", mensaje: "Expediente registrado en estado pendiente." });
      setPatrimonio("");
      setFecha("");
      setArchivo(null);
      if (archivoRef.current) archivoRef.current.value = "";
      router.refresh();
    } catch (error) {
      setEstado({
        tipo: "error",
        mensaje: error instanceof Error ? error.message : "No se pudo crear el expediente.",
      });
    } finally {
      setEnviando(null);
    }
  }

  async function revisar(id: string, accion: "approve" | "reject") {
    setEnviando(id + accion);
    setEstado(null);
    try {
      const marca = listas[id] ?? { gafi: false, ofac: false };
      const respuesta = await fetch(
        `/api/intranet/kyc/${encodeURIComponent(id)}/revisar`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accion,
            gafi: marca.gafi,
            ofac: marca.ofac,
            razon: razones[id] ?? "",
          }),
        },
      );
      const resultado = (await respuesta.json()) as {
        ok?: boolean;
        message?: string;
        status?: string;
      };
      if (!respuesta.ok || !resultado.ok) {
        throw new Error(resultado.message ?? "No se pudo revisar el expediente.");
      }
      setEstado({
        tipo: "ok",
        mensaje:
          resultado.status === "approved"
            ? "KYC aprobado y cliente actualizado."
            : "KYC rechazado y cliente actualizado.",
      });
      router.refresh();
    } catch (error) {
      setEstado({
        tipo: "error",
        mensaje: error instanceof Error ? error.message : "No se pudo revisar el expediente.",
      });
    } finally {
      setEnviando(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="tarjeta-suave rounded-xl border border-line bg-white p-5">
        <h2 className="text-sm font-bold text-orion-dark">Nuevo expediente (UC-03)</h2>
        <p className="mt-1 text-xs text-ink-muted">
         DJ total en revisión: S/ {patrimonioTotal.toLocaleString("es-PE", { minimumFractionDigits: 2 })}.
          La evidencia se guarda en el bucket privado con tipo <span className="font-mono">dj_patrimony</span>.
        </p>

        <form onSubmit={enviar} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <label htmlFor="cliente" className="text-xs font-semibold text-ink-muted">Cliente</label>
            <select
              id="cliente"
              value={clienteId}
              onChange={(evento) => setClienteId(evento.target.value)}
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-orion"
            >
              {clientes.map((cliente) => (
                <option key={cliente.id} value={cliente.id}>
                  {cliente.code} · {cliente.legal_name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="patrimonio" className="text-xs font-semibold text-ink-muted">
              DJ patrimonio (S/)
            </label>
            <input
              id="patrimonio"
              type="number"
              min="0"
              step="0.01"
              required
              value={patrimonio}
              onChange={(evento) => setPatrimonio(evento.target.value)}
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-orion"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="fecha" className="text-xs font-semibold text-ink-muted">Fecha de DJ</label>
            <input
              id="fecha"
              type="date"
              required
              value={fecha}
              onChange={(evento) => setFecha(evento.target.value)}
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-orion"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="evidencia" className="text-xs font-semibold text-ink-muted">
              Evidencia (opcional)
            </label>
            <input
              ref={archivoRef}
              id="evidencia"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx"
              onChange={(evento) => setArchivo(evento.target.files?.[0] ?? null)}
              className="block w-full text-xs text-ink-muted file:mr-2 file:rounded-lg file:border-0 file:bg-orion file:px-3 file:py-2 file:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={enviando === "alta" || !clienteId || !patrimonio || !fecha}
            className="inline-flex min-h-11 items-center gap-2 self-end rounded-lg bg-orion px-5 py-2 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2 lg:col-span-4 lg:justify-self-start"
          >
            <FilePlus2 size={16} aria-hidden="true" />
            {enviando === "alta" ? "Registrando…" : "Registrar KYC"}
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

      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
        <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
          Revisiones pendientes (UC-04)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Expedientes KYC pendientes de revisión</caption>
            <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Cliente</th>
                <th scope="col" className="px-5 py-3 font-semibold">DJ</th>
                <th scope="col" className="px-5 py-3 font-semibold">GAFI</th>
                <th scope="col" className="px-5 py-3 font-semibold">OFAC</th>
                <th scope="col" className="px-5 py-3 font-semibold">Motivo de rechazo</th>
                <th scope="col" className="px-5 py-3 font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sinAcceso || expedientes.length === 0 ? (
                <tr className="border-t border-line">
                  <td colSpan={6} className="px-5 py-8 text-center text-ink-muted">
                    Sin expedientes pendientes o sin acceso según RLS.
                  </td>
                </tr>
              ) : (
                expedientes.map((expediente) => {
                  const estadoKyc = etiquetaEstadoKyc(expediente.status);
                  const marca = listas[expediente.kyc_id] ?? {
                    gafi: expediente.gafi_checked,
                    ofac: expediente.ofac_checked,
                  };
                  const vigente = djVigente(expediente.created_at);
                  const suficiente = patrimonioSuficientePagare(expediente.dj_patrimony);
                  return (
                    <tr key={expediente.kyc_id} className="border-t border-line">
                      <td className="px-5 py-3">
                        <span className="font-medium text-orion-dark">{expediente.code}</span>
                        <span className="ml-2 text-ink-muted">{expediente.legal_name}</span>
                        <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] ${estadoKyc.clase}`}>
                          {estadoKyc.texto}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        S/ {Number(expediente.dj_patrimony ?? 0).toLocaleString("es-PE", { minimumFractionDigits: 2 })}
                        {suficiente ? (
                          <span className="ml-2 text-[10px] text-emerald-700">aptó para pagaré</span>
                        ) : null}
                        {!vigente ? <span className="ml-2 text-[10px] text-amber-700">DJ antigua</span> : null}
                      </td>
                      <td className="px-5 py-3">
                        <input
                          type="checkbox"
                          aria-label={`GAFI verificado para ${expediente.code}`}
                          checked={marca.gafi}
                          onChange={(evento) =>
                            setListas((prev) => ({
                              ...prev,
                              [expediente.kyc_id]: { ...marca, gafi: evento.target.checked },
                            }))
                          }
                          className="size-4 accent-orion"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <input
                          type="checkbox"
                          aria-label={`OFAC verificado para ${expediente.code}`}
                          checked={marca.ofac}
                          onChange={(evento) =>
                            setListas((prev) => ({
                              ...prev,
                              [expediente.kyc_id]: { ...marca, ofac: evento.target.checked },
                            }))
                          }
                          className="size-4 accent-orion"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <input
                          type="text"
                          value={razones[expediente.kyc_id] ?? ""}
                          onChange={(evento) =>
                            setRazones((prev) => ({ ...prev, [expediente.kyc_id]: evento.target.value }))
                          }
                          placeholder="Motivo del rechazo"
                          className="w-full rounded-lg border border-line px-2 py-1 text-xs focus-visible:outline-2 focus-visible:outline-orion"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={enviando !== null || !marca.gafi || !marca.ofac || !vigente}
                            onClick={() => setRevision({ id: expediente.kyc_id, accion: "approve" })}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-orion px-3 text-sm font-semibold text-white disabled:opacity-60"
                          >
                            <Check size={15} aria-hidden="true" />
                            Aprobar
                          </button>
                          <button
                            type="button"
                            disabled={enviando !== null || !(razones[expediente.kyc_id] ?? "").trim()}
                            onClick={() => setRevision({ id: expediente.kyc_id, accion: "reject" })}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-orion disabled:opacity-60"
                          >
                            <X size={15} aria-hidden="true" />
                            Rechazar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={revision !== null}
        onClose={() => setRevision(null)}
        title={revision?.accion === "approve" ? "Confirmar aprobación" : "Confirmar rechazo"}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setRevision(null)}
            >
              Cancelar
            </Button>
            <Button
              variant={revision?.accion === "approve" ? "primary" : "secondary"}
              disabled={enviando !== null}
              onClick={() => {
                if (!revision) return;
                void revisar(revision.id, revision.accion);
                setRevision(null);
              }}
            >
              {revision?.accion === "approve" ? "Aprobar KYC" : "Rechazar KYC"}
            </Button>
          </>
        }
      >
        <p>
          Cliente: <strong>{expedienteEnRevision?.code ?? "—"}</strong> ·{" "}
          {expedienteEnRevision?.legal_name ?? "—"}
        </p>
        <p>
          La operación se registrará en auditoría con tu sesión y segundo factor.
          {revision?.accion === "reject"
            ? " El motivo de rechazo quedará asociado al expediente."
            : " Verifica GAFI/OFAC y la vigencia de la declaración jurada."}
        </p>
      </Modal>
    </section>
  );
}
