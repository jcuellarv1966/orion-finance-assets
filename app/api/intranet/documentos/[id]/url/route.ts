import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/claims";
import { esUuid } from "@/lib/domain/documentos";
import { urlFirmadaDocumento } from "@/lib/storage/documents";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};
const ROLES_INTERNOS = ["admin", "compliance", "operations", "advisor"] as const;

/** Enlace firmado de 1 hora. La ruta y el rol se comprueban antes de firmar. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const claims = await requireRole(ROLES_INTERNOS);
  if (!claims) {
    return NextResponse.json(
      { ok: false, message: "Rol no autorizado." },
      { status: 401, headers: NO_STORE },
    );
  }

  const { id } = await params;
  if (!esUuid(id)) {
    return NextResponse.json(
      { ok: false, message: "Identificador no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("documents")
    .select("path")
    .eq("id", id)
    .maybeSingle();

  if (error || !data?.path) {
    return NextResponse.json(
      { ok: false, message: "Documento no encontrado." },
      { status: 404, headers: NO_STORE },
    );
  }

  try {
    const url = await urlFirmadaDocumento(data.path, 3600);
    return NextResponse.json({ ok: true, url, expiresIn: 3600 }, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { ok: false, message: "No se pudo generar el enlace." },
      { status: 502, headers: NO_STORE },
    );
  }
}
