import { NextResponse } from "next/server";
import { registrarEventoIntranet } from "@/lib/intranet/audit";
import { leerConfigSab, sabConfigurado, sincronizarSab } from "@/lib/integrations/sab";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};

/** P-06 · Sincronización diaria del extracto SAB (INT-05), precedida del cron. */
export async function POST(request: Request) {
  const secreto = process.env.CRON_SECRET?.trim();
  if (!secreto || secreto === "reemplazar" || request.headers.get("authorization") !== `Bearer ${secreto}`) {
    return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 401, headers: NO_STORE });
  }

  const config = leerConfigSab();

  try {
    const admin = createAdminClient();
    const resultado = await sincronizarSab(config, async (filas) => {
      const { data, error } = await admin.schema("app").rpc("import_sab_extract", {
        p_filas: filas,
        p_source_file: config.modo === "http" ? config.apiUrl ?? "api" : config.remotePath ?? "sftp",
      });
      if (error) throw new Error("No se pudo importar el extracto SAB.");
      const importado = data as { ok: boolean; procesadas?: number; errores?: string[] };
      return {
        procesadas: importado.procesadas ?? 0,
        errores: importado.errores ?? [],
      };
    });

    if (!resultado.ok) {
      return NextResponse.json(
        { ok: false, message: resultado.mensaje ?? "No se pudo sincronizar el extracto." },
        { status: 502, headers: NO_STORE },
      );
    }

    if (resultado.omitido) {
      return NextResponse.json(resultado, { headers: NO_STORE });
    }

    const { data: snapshot, error: errorSnapshot } = await admin
      .schema("app")
      .rpc("snapshot_reconciliation", {});

    void registrarEventoIntranet({
      accion: "sab.sync",
      actor: "cron",
      entityId: config.modo === "http" ? config.apiUrl ?? "" : config.remotePath ?? "",
      ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      correlationId: request.headers.get("x-correlation-id"),
    });

    return NextResponse.json(
      { ...resultado, snapshot: errorSnapshot ? null : snapshot },
      { headers: NO_STORE },
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "No se pudo sincronizar el extracto SAB.",
        detail: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 502, headers: NO_STORE },
    );
  }
}
