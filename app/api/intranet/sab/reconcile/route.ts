import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};

/** P-06 · snapshot diario. Solo el cron con CRON_SECRET (antes de las 08:00). */
export async function POST(request: Request) {
  const secreto = process.env.CRON_SECRET?.trim();
  if (!secreto || secreto === "reemplazar" || request.headers.get("authorization") !== `Bearer ${secreto}`) {
    return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 401, headers: NO_STORE });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.schema("app").rpc("snapshot_reconciliation", {});
    if (error) {
      return NextResponse.json(
        { ok: false, message: "No se pudo generar la conciliación." },
        { status: 502, headers: NO_STORE },
      );
    }
    return NextResponse.json({ ok: true, ...(data as object) }, { headers: NO_STORE });
  } catch (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudo generar la conciliación.", detail: error instanceof Error ? error.message : "Error desconocido" },
      { status: 502, headers: NO_STORE },
    );
  }
}
