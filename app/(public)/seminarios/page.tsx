import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { RegistrationForm } from "./registration-form";

export const metadata: Metadata = { title: "Seminarios" };
export const dynamic = "force-dynamic";

type Evento = {
  id: string;
  title: string;
  starts_at: string;
  capacity: number;
  published: boolean;
};

type Disponibilidad = {
  capacity: number;
  confirmed: number;
  waitlist: number;
  is_open: boolean;
};

const formatearFecha = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Lima",
});

/** S3-05 / S3-07 · Agenda pública y control de aforo desde content.events. */
export default async function SeminariosPage() {
  const supabase = await createClient();
  const content = supabase.schema("content");
  const { data: eventos } = await content
    .from("events")
    .select("id, title, starts_at, capacity, published")
    .eq("published", true)
    .gte("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true });

  const agenda = await Promise.all(
    (eventos ?? []).map(async (evento) => {
      const { data } = await content.rpc("event_availability", {
        p_event_id: (evento as Evento).id,
      });
      return {
        evento: evento as Evento,
        disponibilidad: (data as Disponibilidad | null) ?? null,
      };
    }),
  );

  return (
    <section className="space-y-10">
      <header className="max-w-3xl space-y-4">
        <p className="text-xs font-semibold tracking-[0.2em] text-orion uppercase">
          Agenda educativa
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark sm:text-4xl">
          Seminarios
        </h1>
        <p className="text-base leading-7 text-ink-muted">
          Inscripción gratuita con nombre, correo y consentimiento. Los cupos son
          declarados; si se completan, el registro pasa a lista de espera.
        </p>
      </header>

      {agenda.length === 0 ? (
        <p className="rounded-xl border border-line bg-white px-6 py-8 text-sm text-ink-muted">
          No hay seminarios programados en este momento. Vuelve a consultar pronto.
        </p>
      ) : (
        <div className="space-y-6">
          {agenda.map(({ evento, disponibilidad }) => {
            const confirmados = disponibilidad?.confirmed ?? 0;
            const cupos = Math.max((disponibilidad?.capacity ?? evento.capacity) - confirmados, 0);
            const abierto = (disponibilidad?.is_open ?? true) && cupos > 0;

            return (
              <article
                key={evento.id}
                className="rounded-2xl border border-line bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-orion uppercase">
                      {formatearFecha.format(new Date(evento.starts_at))}
                    </p>
                    <h2 className="mt-2 text-xl font-semibold text-orion-dark">
                      {evento.title}
                    </h2>
                  </div>
                  <div className="rounded-lg bg-surface px-4 py-2 text-right text-xs text-ink-muted">
                    <p>
                      <span className="font-semibold text-orion-dark">{cupos}</span> cupos
                    </p>
                    <p>{disponibilidad?.waitlist ?? 0} en lista de espera</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-ink-muted">
                  {cupos > 0
                    ? "Inscripción abierta. Sin datos patrimoniales."
                    : "Cupo completo: se registrará en lista de espera."}
                </p>
                <RegistrationForm eventId={evento.id} abierto={abierto} />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
