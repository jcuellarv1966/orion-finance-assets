import { NextResponse } from "next/server";
import { getVerifiedClaims } from "@/lib/auth/claims";
import { esUuid } from "@/lib/domain/documentos";
import { urlFirmadaDocumento } from "@/lib/storage/documents";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};

/** Documentos del titular: RLS en la consulta y enlace firmado de 10 minutos. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const claims = await getVerifiedClaims();
  if (!claims || claims.aal !== "aal2") {
    return NextResponse.json({ ok: false, message: "Sin sesión verificada." }, { status: 401, headers: NO_STORE });
  }

  const { id } = await params;
  if (!esUuid(id)) {
    return NextResponse.json({ ok: false, message: "Identificador no válido." }, { status: 400, headers: NO_STORE });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("documents")
    .select("path")
    .eq("id", id)
    .maybeSingle();

  if (error || !data?.path) {
    return NextResponse.json({ ok: false, message: "Documento no disponible." }, { status: 404, headers: NO_STORE });
  }

  try {
    const url = await urlFirmadaDocumento(data.path, 600);
    return NextResponse.json({ ok: true, url }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ ok: false, message: "No se pudo generar el enlace." }, { status: 502, headers: NO_STORE });
  }
}
