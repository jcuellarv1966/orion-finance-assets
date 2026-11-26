import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { enviarConfirmacionSeminario } from "@/lib/integrations/mailer";
import { enviarRegistroCrm } from "@/lib/integrations/crm";
import { enviarEventoErp } from "@/lib/integrations/erp";
import { enviarComprobanteSunat } from "@/lib/integrations/sunat";
import {
  comoCorreo,
  comoEventoIntegracion,
  comoRegistroCrm,
  crearGatewaySupabase,
  despacharPendientes,
} from "@/lib/integrations/outbox";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0" };

/** Worker de integraciones: INT-06, INT-02, INT-03 (ERP) e INT-04 (SUNAT). Solo CRON_SECRET. */
function autorizado(request: Request): boolean {
  const secreto = process.env.CRON_SECRET?.trim();
  if (!secreto || secreto === "reemplazar") return false;
  return request.headers.get("authorization") === `Bearer ${secreto}`;
}

export async function POST(request: Request) {
  if (!autorizado(request)) {
    return NextResponse.json(
      { ok: false, message: "No autorizado." },
      { status: 401, headers: NO_STORE },
    );
  }

  try {
    const supabase = createAdminClient();
    const gateway = crearGatewaySupabase(supabase);
    const resultado = await despacharPendientes(gateway, {
      seminar_confirmation: (fila) => enviarConfirmacionSeminario(comoCorreo(fila)),
      crm_registration: (fila) => enviarRegistroCrm(comoRegistroCrm(fila)),
      erp_sync: (fila) => enviarEventoErp(comoEventoIntegracion(fila)),
      sunat_invoice: (fila) => enviarComprobanteSunat(comoEventoIntegracion(fila)),
    });
    return NextResponse.json({ ok: true, ...resultado }, { headers: NO_STORE });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "Error desconocido";
    return NextResponse.json(
      { ok: false, message: "No se pudo despachar la cola.", detail: mensaje },
      { status: 502, headers: NO_STORE },
    );
  }
}
