import type { Metadata } from "next";
import FormularioTicket from "./formulario-ticket";

export const metadata: Metadata = { title: "Soporte" };
export const dynamic = "force-dynamic";

export default function SoportePage() {
  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-25 · Extranet / Soporte
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          Reportar una incidencia
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Si tienes algún problema con tu cuenta, cartera o documentos, envíanos un mensaje.
          El ticket quedará registrado y un ejecutivo se contactará contigo.
        </p>
      </div>

      <FormularioTicket />
    </section>
  );
}
