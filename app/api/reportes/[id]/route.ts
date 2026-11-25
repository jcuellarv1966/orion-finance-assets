import { getVerifiedClaims } from "@/lib/auth/claims";
import { esUuid } from "@/lib/domain/documentos";
import { formatearMoneda, formatearPorcentaje } from "@/lib/domain/intranet";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { generarPdfEstadoDeCuenta } from "@/lib/reports/pdf";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};

/** UC-06 · PDF con marca de agua, solo del titular y solo si el cierre está aprobado. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const claims = await getVerifiedClaims();
  if (!claims) {
    return Response.json({ ok: false, message: "Sin sesión." }, { status: 401, headers: NO_STORE });
  }
  if (claims.aal !== "aal2") {
    return Response.json({ ok: false, message: "Se requiere MFA." }, { status: 403, headers: NO_STORE });
  }

  const { id } = await params;
  if (!esUuid(id)) {
    return Response.json({ ok: false, message: "Identificador no válido." }, { status: 400, headers: NO_STORE });
  }

  const supabase = await createClient();
  const { data: estado, error: errorEstado } = await supabase
    .schema("app")
    .from("account_statements")
    .select("id,client_id,period,status")
    .eq("id", id)
    .maybeSingle();

  if (errorEstado || !estado || estado.status !== "approved") {
    return Response.json(
      { ok: false, message: "Estado de cuenta no disponible." },
      { status: 404, headers: NO_STORE },
    );
  }

  const [{ data: cliente }, { data: resumen }, { data: twr }, { data: posiciones }] =
    await Promise.all([
      supabase.schema("app").from("clients").select("legal_name").eq("id", estado.client_id).maybeSingle(),
      supabase.schema("app").from("vw_client_summary").select("aum").eq("client_id", estado.client_id).maybeSingle(),
      supabase.schema("app").from("vw_client_twr").select("twr").eq("client_id", estado.client_id).maybeSingle(),
      supabase.schema("app").from("positions").select("instrument").eq("client_id", estado.client_id),
    ]);

  const pdf = generarPdfEstadoDeCuenta({
    cliente: cliente?.legal_name ?? claims.email ?? "Titular",
    periodo: estado.period,
    aum: formatearMoneda(resumen?.aum ?? 0),
    twr: formatearPorcentaje(twr?.twr ?? 0),
    instrumentos: new Set((posiciones ?? []).map((fila) => fila.instrument)).size,
    emitido: new Date().toLocaleDateString("es-PE"),
  });

  void registrarEventoIntranet({
    accion: "report.download",
    actor: claims.sub,
    entityId: id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    correlationId: request.headers.get("x-correlation-id"),
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      ...NO_STORE,
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="estado-cuenta-${estado.period.slice(0, 7)}.pdf"`,
    },
  });
}
