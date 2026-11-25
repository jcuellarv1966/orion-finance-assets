import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/claims";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import {
  esMimePermitido,
  validarRegistroDocumento,
  type ResultadoValidacion,
} from "@/lib/domain/documentos";
import {
  eliminarArchivoDocumento,
  subirArchivoDocumento,
} from "@/lib/storage/documents";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};
const ROLES_INTERNOS = ["admin", "compliance", "operations", "advisor"] as const;
const LIMITE_BYTES = 52_428_800; // 50 MB, igual que el bucket del stack.

type ResultadoRpc = { ok: boolean; id?: string; version?: number; error?: string };

/** S4 · carga privada: Storage (service_role) + metadatos (RLS del usuario). */
export async function POST(request: Request) {
  const claims = await requireRole(ROLES_INTERNOS);
  if (!claims) {
    return NextResponse.json(
      { ok: false, message: "Rol no autorizado." },
      { status: 401, headers: NO_STORE },
    );
  }

  let formulario: FormData;
  try {
    formulario = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Se esperaba un formulario con archivo." },
      { status: 400, headers: NO_STORE },
    );
  }

  const archivo = formulario.get("file");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return NextResponse.json(
      { ok: false, message: "Selecciona un archivo." },
      { status: 400, headers: NO_STORE },
    );
  }
  if (archivo.size > LIMITE_BYTES || !esMimePermitido(archivo.type)) {
    return NextResponse.json(
      { ok: false, message: "Archivo demasiado grande o tipo no permitido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const ruta = String(formulario.get("path") ?? "");
  const validacion: ResultadoValidacion = validarRegistroDocumento({
    kind: formulario.get("kind"),
    path: ruta,
  });
  if (!validacion.ok) {
    return NextResponse.json(
      { ok: false, error: validacion.error, message: validacion.message },
      { status: 400, headers: NO_STORE },
    );
  }

  const { path } = validacion.value;
  try {
    await subirArchivoDocumento(path, archivo);
  } catch {
    return NextResponse.json(
      { ok: false, message: "No se pudo subir el archivo al almacenamiento." },
      { status: 502, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.schema("app").rpc("register_document", {
    p_kind: validacion.value.kind,
    p_path: path,
  });

  if (error || !(data as ResultadoRpc | null)?.ok) {
    await eliminarArchivoDocumento(path).catch(() => undefined);
    return NextResponse.json(
      { ok: false, message: "No se pudo registrar el documento." },
      { status: 502, headers: NO_STORE },
    );
  }

  const resultado = data as ResultadoRpc;
  void registrarEventoIntranet({
    accion: "document.register",
    actor: claims.sub,
    entityId: resultado.id ?? "",
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return NextResponse.json(
    { ok: true, id: resultado.id, version: resultado.version, path },
    { headers: NO_STORE },
  );
}
