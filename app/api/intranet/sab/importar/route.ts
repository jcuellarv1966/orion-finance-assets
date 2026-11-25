import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/claims";
import { parsearCsvSab } from "@/lib/domain/sab";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};
const ROLES_INTERNOS = ["admin", "compliance", "operations"] as const;
const LIMITE_BYTES = 5_242_880;

type ResultadoRpc = {
  ok: boolean;
  procesadas?: number;
  errores?: string[];
  error?: string;
};

/** UC-09 · importación del extracto SAB desde CSV. Upsert idempotente en BD. */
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
    return NextResponse.json({ ok: false, message: "Se esperaba un archivo CSV." }, { status: 400, headers: NO_STORE });
  }

  const archivo = formulario.get("file");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return NextResponse.json({ ok: false, message: "Selecciona un archivo CSV." }, { status: 400, headers: NO_STORE });
  }
  if (archivo.size > LIMITE_BYTES) {
    return NextResponse.json({ ok: false, message: "El archivo supera 5 MB." }, { status: 400, headers: NO_STORE });
  }

  const parseo = parsearCsvSab(await archivo.text());
  if (!parseo.ok) {
    return NextResponse.json(
      { ok: false, error: parseo.error, message: parseo.message },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.schema("app").rpc("import_sab_extract", {
    p_filas: parseo.filas,
    p_source_file: archivo.name,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo importar el extracto." },
      { status: 502, headers: NO_STORE },
    );
  }

  const resultado = data as ResultadoRpc | null;
  if (!resultado?.ok) {
    return NextResponse.json(
      { ok: false, error: resultado?.error ?? "unknown", message: "No se pudo importar el extracto." },
      { status: 400, headers: NO_STORE },
    );
  }

  void registrarEventoIntranet({
    accion: "sab.import",
    actor: claims.sub,
    entityId: archivo.name,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return NextResponse.json(
    {
      ok: true,
      procesadas: resultado.procesadas ?? 0,
      errores: resultado.errores ?? [],
    },
    { headers: NO_STORE },
  );
}
