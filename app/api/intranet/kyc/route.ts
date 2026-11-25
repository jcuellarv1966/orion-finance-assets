import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/claims";
import { esMimePermitido, validarRegistroDocumento } from "@/lib/domain/documentos";
import { validarAltaKyc } from "@/lib/domain/kyc";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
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
const LIMITE_BYTES = 52_428_800;

type ResultadoRpc = { ok: boolean; id?: string; error?: string };

/** UC-03 · alta de KYC. Evidencia DJ en Storage, expediente en BD por RPC. */
export async function POST(request: Request) {
  const claims = await requireRole(ROLES_INTERNOS);
  if (!claims) {
    return NextResponse.json({ ok: false, message: "Rol no autorizado." }, { status: 401, headers: NO_STORE });
  }
  if (claims.aal !== "aal2") {
    return NextResponse.json({ ok: false, message: "Se requiere MFA (aal2)." }, { status: 403, headers: NO_STORE });
  }

  let formulario: FormData;
  try {
    formulario = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "Se esperaba un formulario." }, { status: 400, headers: NO_STORE });
  }

  const validacion = validarAltaKyc({
    clientId: formulario.get("clientId"),
    djPatrimonio: formulario.get("djPatrimonio"),
    djDate: formulario.get("djDate"),
    path: formulario.get("path"),
  });
  if (!validacion.ok) {
    return NextResponse.json(
      { ok: false, error: validacion.error, message: validacion.message },
      { status: 400, headers: NO_STORE },
    );
  }

  const archivo = formulario.get("file");
  let rutaEvidencia: string | null = validacion.value.path;
  let subido = false;

  if (archivo instanceof File && archivo.size > 0) {
    if (archivo.size > LIMITE_BYTES || !esMimePermitido(archivo.type)) {
      return NextResponse.json(
        { ok: false, message: "Archivo demasiado grande o tipo no permitido." },
        { status: 400, headers: NO_STORE },
      );
    }
    if (!rutaEvidencia) {
      const nombre = archivo.name.replace(/[^A-Za-z0-9._-]/g, "_");
      rutaEvidencia = `kyc/${validacion.value.clientId}/${nombre}`;
    }
    const validaRuta = validarRegistroDocumento({
      kind: "dj_patrimony",
      path: rutaEvidencia,
    });
    if (!validaRuta.ok) {
      return NextResponse.json(
        { ok: false, error: validaRuta.error, message: validaRuta.message },
        { status: 400, headers: NO_STORE },
      );
    }
    try {
      await subirArchivoDocumento(rutaEvidencia, archivo);
      subido = true;
    } catch {
      return NextResponse.json(
        { ok: false, message: "No se pudo subir la evidencia." },
        { status: 502, headers: NO_STORE },
      );
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase.schema("app").rpc("submit_kyc", {
    p_client_id: validacion.value.clientId,
    p_dj_patrimonio: validacion.value.djPatrimonio,
    p_dj_date: validacion.value.djDate,
    p_dj_path: rutaEvidencia,
  });

  if (error || !(data as ResultadoRpc | null)?.ok) {
    if (subido && rutaEvidencia) await eliminarArchivoDocumento(rutaEvidencia).catch(() => undefined);
    return NextResponse.json(
      { ok: false, message: "No se pudo crear el expediente KYC." },
      { status: 502, headers: NO_STORE },
    );
  }

  const resultado = data as ResultadoRpc;
  void registrarEventoIntranet({
    accion: "kyc.submit",
    actor: claims.sub,
    entityId: resultado.id ?? "",
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return NextResponse.json(
    { ok: true, id: resultado.id, status: "pending", path: rutaEvidencia },
    { headers: NO_STORE },
  );
}
