import type { Metadata } from "next";
import Image from "next/image";
import { CalendarDays, Clock3, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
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

/** S3-05 / S3-07 · Agenda pública y control de aforo desde content.events.
 *  S14 · fecha destacada, badge de cupo y tarjetas compactas. */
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
    <section className="space-y-10 md:space-y-12">
      <header className="grid gap-6 md:grid-cols-[minmax(0,1fr)_280px] md:items-center">
        <div className="max-w-3xl space-y-4">
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-orion uppercase">
            <CalendarDays size={16} aria-hidden="true" />
            Agenda educativa
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-orion-dark sm:text-4xl">
            Seminarios
          </h1>
          <p className="text-base leading-7 text-ink-muted md:text-lg">
            Inscripción gratuita con nombre, correo y consentimiento. Los cupos son
            declarados; si se completan, el registro pasa a lista de espera.
          </p>
        </div>
        <div className="relative h-40 overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)] md:h-44">
          <Image
            src="/images/seminarios-orion.jpg"
            alt="Público asistiendo a una charla educativa"
            fill
            sizes="(max-width: 768px) 100vw, 280px"
            className="object-cover"
          />
        </div>
      </header>

      {agenda.length === 0 ? (
        <EmptyState
          title="No hay seminarios programados"
          description="Vuelve a consultar pronto. Publicamos nuevas fechas con anticipación."
          icon={<CalendarDays size={24} strokeWidth={1.75} />}
        />
      ) : (
        <div className="space-y-6">
          {agenda.map(({ evento, disponibilidad }) => {
            const confirmados = disponibilidad?.confirmed ?? 0;
            const cupos = Math.max((disponibilidad?.capacity ?? evento.capacity) - confirmados, 0);
            const abierto = (disponibilidad?.is_open ?? true) && cupos > 0;

            return (
              <Card key={evento.id} className="space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-orion-soft text-orion"
                    >
                      <CalendarDays size={20} strokeWidth={1.75} />
                    </span>
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-medium text-orion">
                        <Clock3 size={14} aria-hidden="true" />
                        {formatearFecha.format(new Date(evento.starts_at))}
                      </p>
                      <h2 className="mt-1 text-xl font-semibold text-orion-dark">
                        {evento.title}
                      </h2>
                    </div>
                  </div>
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <Badge tone={cupos > 0 ? "success" : "warning"}>
                      <Users size={14} aria-hidden="true" className="mr-1" />
                      {cupos} cupos
                    </Badge>
                    <p className="text-sm text-ink-muted">
                      {disponibilidad?.waitlist ?? 0} en lista de espera
                    </p>
                  </div>
                </div>
                <p className="text-sm leading-6 text-ink-muted">
                  {cupos > 0
                    ? "Inscripción abierta. Sin datos patrimoniales."
                    : "Cupo completo: se registrará en lista de espera."}
                </p>
                <RegistrationForm eventId={evento.id} abierto={abierto} />
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
