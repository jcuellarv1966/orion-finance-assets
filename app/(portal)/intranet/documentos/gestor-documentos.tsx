"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Check, Download, FilePlus2 } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  KIND_DOCUMENTO,
  etiquetaKind,
  type DocumentoAgrupado,
} from "@/lib/domain/documentos";

type Estado = { tipo: "ok" | "error"; mensaje: string };

export default function GestorDocumentos({
  documentos,
  sinAcceso,
}: {
  documentos: DocumentoAgrupado[];
  sinAcceso: boolean;
}) {
  const router = useRouter();
  const archivoRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<string>(KIND_DOCUMENTO[0]);
  const [path, setPath] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [enviando, setEnviando] = useState(false);

  function rutaEfectiva(): string {
    if (path.trim()) return path.trim();
    if (archivo) {
      return `documentos/${archivo.name.replace(/[^A-Za-z0-9._-]/g, "_")}`;
    }
    return "";
  }

  async function registrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const ruta = rutaEfectiva();
    if (!ruta) {
      setEstado({ tipo: "error", mensaje: "Indica la ruta o selecciona un archivo." });
      return;
    }

    setEnviando(true);
    setEstado(null);

    try {
      let respuesta: Response;
      if (archivo) {
        const formulario = new FormData();
        formulario.set("kind", kind);
        formulario.set("path", ruta);
        formulario.set("file", archivo);
        respuesta = await fetch("/api/intranet/documentos/upload", {
          method: "POST",
          body: formulario,
        });
      } else {
        respuesta = await fetch("/api/intranet/documentos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind, path: ruta }),
        });
      }

      const datos = (await respuesta.json()) as {
        ok?: boolean;
        message?: string;
        version?: number;
      };
      if (!respuesta.ok || !datos.ok) {
        throw new Error(datos.message ?? "No se pudo registrar el documento.");
      }

      setEstado({
        tipo: "ok",
        mensaje: `${archivo ? "Archivo cargado" : "Documento registrado"} en la versión ${datos.version ?? 1}.`,
      });
      setPath("");
      setArchivo(null);
      if (archivoRef.current) archivoRef.current.value = "";
      router.refresh();
    } catch (error) {
      setEstado({
        tipo: "error",
        mensaje:
          error instanceof Error ? error.message : "No se pudo registrar el documento.",
      });
    } finally {
      setEnviando(false);
    }
  }

  async function aprobar(id: string) {
    setEstado(null);
    try {
      const respuesta = await fetch(
        `/api/intranet/documentos/${encodeURIComponent(id)}/aprobar`,
        { method: "POST" },
      );
      const datos = (await respuesta.json()) as { ok?: boolean; message?: string };
      if (!respuesta.ok || !datos.ok) {
        throw new Error(datos.message ?? "No se pudo aprobar el documento.");
      }
      setEstado({ tipo: "ok", mensaje: "Documento aprobado por Cumplimiento." });
      router.refresh();
    } catch (error) {
      setEstado({
        tipo: "error",
        mensaje: error instanceof Error ? error.message : "No se pudo aprobar el documento.",
      });
    }
  }

  async function descargar(id: string) {
    setEstado(null);
    try {
      const respuesta = await fetch(
        `/api/intranet/documentos/${encodeURIComponent(id)}/url`,
        { headers: { "Cache-Control": "no-store" } },
      );
      const datos = (await respuesta.json()) as { ok?: boolean; url?: string; message?: string };
      if (!respuesta.ok || !datos.ok || !datos.url) {
        throw new Error(datos.message ?? "No se pudo generar la descarga.");
      }
      window.open(datos.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      setEstado({
        tipo: "error",
        mensaje: error instanceof Error ? error.message : "No se pudo descargar.",
      });
    }
  }

  return (
    <section className="space-y-4">
      <div className="tarjeta-suave rounded-xl border border-line bg-white p-5">
        <h2 className="text-sm font-bold text-orion-dark">Registrar documento</h2>
        <p className="mt-1 text-xs text-ink-muted">
          Sube un archivo al bucket privado o registra solo sus metadatos. Si omites la
          ruta, se usa <span className="font-mono">documentos/&lt;nombre&gt;</span>. La versión
          se asigna en la base de datos con bloqueo de fila.
        </p>

        {enviando ? (
          <div className="mt-4 space-y-2" aria-hidden="true">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : null}

        <form onSubmit={registrar} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
            <div className="space-y-1">
              <label htmlFor="kind" className="text-xs font-semibold text-ink-muted">
                Tipo
              </label>
              <select
                id="kind"
                value={kind}
                onChange={(evento) => setKind(evento.target.value)}
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-orion"
              >
                {KIND_DOCUMENTO.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {etiquetaKind(opcion)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="path" className="text-xs font-semibold text-ink-muted">
                Ruta del documento
              </label>
              <input
                id="path"
                type="text"
                value={path}
                onChange={(evento) => setPath(evento.target.value)}
                placeholder="clientes/uno/identidad.pdf"
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-orion"
              />
            </div>

            <button
              type="submit"
              disabled={enviando || (!archivo && path.trim().length === 0)}
              className="inline-flex min-h-11 items-center gap-2 self-end rounded-lg bg-orion px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              <FilePlus2 size={16} aria-hidden="true" />
              {enviando ? "Registrando…" : "Registrar"}
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="archivo" className="text-xs font-semibold text-ink-muted">
              Archivo (opcional · PDF, imagen o documento · máx. 50 MB)
            </label>
            <input
              ref={archivoRef}
              id="archivo"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx"
              onChange={(evento) => setArchivo(evento.target.files?.[0] ?? null)}
              className="block w-full text-xs text-ink-muted file:mr-3 file:rounded-lg file:border-0 file:bg-orion file:px-4 file:py-2 file:text-white"
            />
          </div>
        </form>

        {estado && (
          <p
            role={estado.tipo === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`mt-4 rounded-lg p-3 text-sm ${
              estado.tipo === "error"
                ? "bg-red-50 text-red-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {estado.mensaje}
          </p>
        )}
      </div>

      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
        <h2 className="border-b border-line px-5 py-4 text-sm font-bold text-orion-dark">
          Versiones registradas
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Versiones de documentos registradas</caption>
            <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Ruta</th>
                <th scope="col" className="px-5 py-3 font-semibold">Tipo</th>
                <th scope="col" className="px-5 py-3 font-semibold">Versión</th>
                <th scope="col" className="px-5 py-3 font-semibold">Estado</th>
                <th scope="col" className="px-5 py-3 font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sinAcceso || documentos.length === 0 ? (
                <tr className="border-t border-line">
                  <td colSpan={5} className="px-5 py-8 text-center text-ink-muted">
                    Sin documentos visibles para este rol (RLS).
                  </td>
                </tr>
              ) : (
                documentos.map((documento) => (
                  <tr key={documento.path} className="border-t border-line">
                    <td className="px-5 py-3 font-mono text-xs text-ink-muted">
                      {documento.path}
                    </td>
                    <td className="px-5 py-3">{etiquetaKind(documento.kind)}</td>
                    <td className="px-5 py-3">
                      v{documento.version} <span className="text-ink-muted">({documento.versiones})</span>
                    </td>
                    <td className="px-5 py-3">
                      {documento.aprobado ? (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
                          Aprobado
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-700">
                          Pendiente
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void descargar(documento.id)}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-orion"
                        >
                          <Download size={15} aria-hidden="true" />
                          Descargar
                        </button>
                        <button
                          type="button"
                          onClick={() => void aprobar(documento.id)}
                          disabled={documento.aprobado}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-orion disabled:opacity-60"
                          title="La aprobación requiere un rol interno (app.approve_document)"
                        >
                          <Check size={15} aria-hidden="true" />
                          {documento.aprobado ? "Aprobado" : "Aprobar"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
