import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/claims";
import { validarRegistroDocumento } from "@/lib/domain/documentos";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};
const ROLES_INTERNOS = ["admin", "compliance", "operations", "advisor"] as const;

type ResultadoRpc = {
  ok: boolean;
  id?: string;
  version?: number;
  error?: string;
};

/** P-01/P-03: alta versionada de documentos. La versión la asigna la BD. */
export async function POST(request: Request) {
  const claims = await requireRole(ROLES_INTERNOS);
  if (!claims) {
    return NextResponse.json(
      { ok: false, message: "Rol no autorizado." },
      { status: 401, headers: NO_STORE },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Solicitud no válida." },
      { status: 400, headers: NO_STORE },
    );
  }

  const validacion = validarRegistroDocumento(payload);
  if (!validacion.ok) {
    return NextResponse.json(
      { ok: false, error: validacion.error, message: validacion.message },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.schema("app").rpc("register_document", {
    p_kind: validacion.value.kind,
    p_path: validacion.value.path,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo registrar el documento." },
      { status: 502, headers: NO_STORE },
    );
  }

  const resultado = data as ResultadoRpc | null;
  if (!resultado?.ok) {
    return NextResponse.json(
      { ok: false, error: resultado?.error ?? "unknown", message: "Ruta o rol no válidos." },
      { status: 400, headers: NO_STORE },
    );
  }

  void registrarEventoIntranet({
    accion: "document.register",
    actor: claims.sub,
    entityId: resultado.id ?? "",
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return NextResponse.json(
    { ok: true, id: resultado.id, version: resultado.version },
    { headers: NO_STORE },
  );
}
