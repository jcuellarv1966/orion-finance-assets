import type { Metadata } from "next";
import { DataTable } from "@/components/ui/DataTable";
import { createClient } from "@/lib/supabase/server";
import { formatearMoneda } from "@/lib/domain/intranet";
import { calcularPagare } from "@/lib/domain/pagare";

export const metadata: Metadata = { title: "Mis pagarés" };
export const dynamic = "force-dynamic";

type FilaPagare = {
  id: string;
  serial: string;
  principal: number | string;
  tea: number | string;
  withholding: number | string | null;
  due_date: string;
  status: string;
};

function datosPagare(pagare: FilaPagare) {
  const calculo = calcularPagare({
    principal: Number(pagare.principal),
    tea: Number(pagare.tea),
  });
  const fecha = new Date(pagare.due_date);
  const dias = Math.ceil((fecha.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return { calculo, fecha, dias };
}

export default async function PagaresPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("pagares")
    .select("id,serial,principal,tea,withholding,due_date,status")
    .order("due_date", { ascending: true });

  const filas = (data ?? []) as FilaPagare[];
  const huboError = Boolean(error);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-semibold tracking-[0.18em] text-orion uppercase">
          WF-22 · Extranet / Pagarés
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          Mis pagarés
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Consulta los pagarés suscrito bajo tu titularidad. La retención del 5% (PDT 0617)
          se aplica automáticamente por la base de datos y no puede evitarse desde la aplicación.
        </p>
      </div>

      {huboError && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          No se pudieron cargar los pagarés. Verifica tu sesión y permisos.
        </p>
      )}

      <div className="tarjeta-suave overflow-hidden rounded-xl border border-line bg-white">
        <DataTable
          caption="Pagarés del cliente"
          vacio="No tienes pagarés registrados o no tienes acceso según RLS."
          filas={filas}
          columnas={[
            { clave: "serial", etiqueta: "Serial", celda: (p) => p.serial },
            { clave: "principal", etiqueta: "Principal", celda: (p) => formatearMoneda(p.principal) },
            { clave: "tea", etiqueta: "TEA", celda: (p) => `${(Number(p.tea) * 100).toFixed(2)}%` },
            {
              clave: "bruto",
              etiqueta: "Interés bruto",
              celda: (p) => formatearMoneda(datosPagare(p).calculo.interesBruto),
            },
            {
              clave: "retencion",
              etiqueta: "Retención 5%",
              celda: (p) => formatearMoneda(datosPagare(p).calculo.retencionIr),
            },
            {
              clave: "total",
              etiqueta: "Total a pagar",
              celda: (p) => formatearMoneda(datosPagare(p).calculo.totalAPagar),
            },
            {
              clave: "vence",
              etiqueta: "Vence",
              celda: (p) => {
                const { fecha, dias } = datosPagare(p);
                return (
                  <span className={dias <= 15 ? "font-semibold text-red-700" : ""}>
                    {fecha.toLocaleDateString("es-PE")} ({dias} días)
                  </span>
                );
              },
            },
            {
              clave: "estado",
              etiqueta: "Estado",
              celda: (p) => <span className="rounded-full bg-surface px-3 py-1 text-xs">{p.status}</span>,
            },
          ]}
        />
      </div>

      <p className="text-sm text-ink-muted">
        El interés bruto = Principal × TEA. La retención = Interés bruto × 5% (PDT 0617).
        El total a pagar = Principal + Interés bruto − Retención. Los pagarés se liquidan por
        transferencia bancaria fuera de la plataforma; no existe botón de pago en ORIÓN.
      </p>
    </section>
  );
}
