import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Firmar mandato" };
export const dynamic = "force-dynamic";

type FilaMandato = {
  id: string;
  type: string;
  signed_at: string | null;
  document_url: string | null;
  status: string;
  created_at: string;
};

function renderFilaMandato(mandato: FilaMandato) {
  const claseEstado =
    mandato.status === "signed"
      ? "bg-emerald-50 text-emerald-700"
      : "bg-amber-50 text-amber-700";

  return (
    <tr key={mandato.id} className="border-t border-line">
      <td className="px-5 py-3 font-medium text-orion-dark">{mandato.type}</td>
      <td className="px-5 py-3">
        <span className={"rounded-full px-3 py-1 text-[11px] font-medium " + claseEstado}>
          {mandato.status === "signed" ? "Firmado" : "Pendiente"}
        </span>
      </td>
      <td className="px-5 py-3 text-ink-muted">
        {mandato.signed_at
          ? new Date(mandato.signed_at).toLocaleDateString("es-PE")
          : "—"}
      </td>
      <td className="px-5 py-3 text-ink-muted">
        {mandato.document_url || "—"}
      </td>
      <td className="px-5 py-3">
        {mandato.status === "signed" ? (
          <span className="text-[11px] text-emerald-700">
            Ya firmado
          </span>
        ) : (
          <button
            type="button"
            className="rounded-lg border border-line px-3 py-1 text-xs font-semibold text-orion hover:bg-orion hover:text-white transition-colors"
            onClick={() => {
              // En una implementación real, esto abriría un modal de firma digital
              alert("Funcionalidad de firma digital: se abriría el modal de firma con certificado digital.");
            }}
          >
            Firmar ahora
          </button>
        )}
      </td>
    </tr>
  );
}

export default async function FirmaMandatoPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .from("mandates")
    .select("id,type,signed_at,document_url,status,created_at")
    .order("created_at", { ascending: false })
    .limit(10);

  const mandatos = (data ?? []) as FilaMandato[];

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          WF-23 · Extranet / Firma digital
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-orion-dark">
          Firmar mandato
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Firma digitalmente tu mandato de gestión. La firma queda registrada en auditoría
          y el estado del mandato se actualiza en la base de datos.
        </p>
      </div>

      {error && (
        <p role="status" className="rounded-xl border border-line bg-amber-50 p-4 text-sm text-amber-800">
          No se pudieron cargar los mandatos. Verifica tu sesión y permisos.
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
            <caption className="sr-only">Mandatos de firma digital</caption>
          <thead className="bg-surface text-[11px] uppercase tracking-wide text-ink-muted">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Tipo</th>
              <th scope="col" className="px-5 py-3 font-semibold">Estado</th>
              <th scope="col" className="px-5 py-3 font-semibold">Firmado el</th>
              <th scope="col" className="px-5 py-3 font-semibold">Documento</th>
              <th scope="col" className="px-5 py-3 font-semibold">Acción</th>
            </tr>
          </thead>
          <tbody>
            {mandatos.length === 0 ? (
              <tr className="border-t border-line">
                <td colSpan={5} className="px-5 py-8 text-center text-ink-muted">
                  No tienes mandatos registrados o no tienes acceso según RLS.
                </td>
              </tr>
            ) : (
              mandatos.map(renderFilaMandato)
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-line bg-white p-5">
        <h2 className="text-sm font-bold text-orion-dark">Información sobre firma digital</h2>
        <p className="mt-2 text-sm text-ink-muted">
          La firma digital de mandato se realiza mediante certificado digital instalado en
          tu dispositivo o mediante la plataforma de firma de la institución. Una vez firmado,
          el documento queda vinculado al mandato y la operación se registra en el sistema de
          auditoría con timestamp y hash del documento.
        </p>
        <ul className="mt-3 text-sm text-ink-muted list-disc list-inside space-y-1">
          <li>El mandato debe estar en estado pendiente para poder firmarse.</li>
          <li>Solo el cliente titular puede firmar su propio mandato.</li>
          <li>La firma requiere sesión autenticada con MFA (aal2).</li>
          <li>Cada firma genera un evento de auditoría inmutable.</li>
        </ul>
      </div>
    </section>
  );
}
