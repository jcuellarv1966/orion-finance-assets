import { NextResponse } from "next/server";
import { getVerifiedClaims } from "@/lib/auth/claims";
import { formatearMoneda } from "@/lib/domain/intranet";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
};

/** UC-12: Tesorería - Consultar pagarés por vencer (últimos 15 días). */
export async function GET(request: Request) {
  const claims = await getVerifiedClaims();
  if (!claims) {
    return NextResponse.json({ ok: false, message: "Sin sesión." }, { status: 401, headers: NO_STORE });
  }
  if (!["admin", "compliance", "operations", "advisor"].includes(claims.role ?? "")) {
    return NextResponse.json({ ok: false, message: "Rol no autorizado." }, { status: 403, headers: NO_STORE });
  }
  if (claims.aal !== "aal2") {
    return NextResponse.json({ ok: false, message: "Se requiere MFA (aal2)." }, { status: 403, headers: NO_STORE });
  }

  const supabase = await createClient();
  const hoy = new Date();
  const quinceDias = new Date(hoy.getTime() + 15 * 24 * 60 * 60 * 1000);

  const { data, error } = await supabase
    .schema("app")
    .from("pagares")
    .select("id,serial,principal,withholding,due_date,status,clients(code,legal_name)")
    .gte("due_date", hoy.toISOString().split("T")[0])
    .lte("due_date", quinceDias.toISOString().split("T")[0])
    .eq("status", "active")
    .order("due_date", { ascending: true });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "No se pudieron cargar los vencimientos." },
      { status: 502, headers: NO_STORE },
    );
  }

  const filas = (data ?? []) as Array<{
    id: string;
    serial: string;
    principal: number | string;
    withholding: number | string | null;
    due_date: string;
    status: string;
    clients: Array<{ code: string; legal_name: string }>;
  }>;

  return NextResponse.json(
    {
      ok: true,
      pagares: filas.map((f) => ({
        id: f.id,
        serial: f.serial,
        client_code: f.clients[0]?.code ?? "",
        legal_name: f.clients[0]?.legal_name ?? "",
        principal: formatearMoneda(f.principal),
        withholding: formatearMoneda(f.withholding ?? 0),
        due_date: f.due_date,
        status: f.status,
      })),
    },
    { headers: NO_STORE },
  );
}
