"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = { next: string };

export function LoginForm({ next }: Props) {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<string | null>(null);
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");

  async function ingresarConGoogle() {
    setCargando(true);
    setError(null);
    setDetalle(null);

    // El flujo PKCE calcula el code_challenge con crypto.subtle, disponible
    // solo en contextos seguros. La IP de red del `next dev` no lo es.
    if (!window.isSecureContext || !window.crypto?.subtle) {
      setError("Abre esta página en http://localhost:3000/login. La IP de red no permite PKCE.");
      setCargando(false);
      return;
    }

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch (causa) {
      const mensaje = causa instanceof Error ? causa.message : String(causa);
      console.error("[ORION] signInWithOAuth", causa);
      setDetalle(mensaje);
      setError("No se pudo iniciar sesión con Google. Intenta nuevamente.");
      setCargando(false);
    }
  }

  async function ingresarConCorreo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: correo,
        password: clave,
      });
      if (error) {
        setError("Credenciales inválidas o cuenta no aprovisionada. Contacta al administrador.");
        setCargando(false);
        return;
      }
      router.replace("/mfa?next=" + encodeURIComponent(next));
    } catch {
      setError("No se pudo completar el acceso. Intenta nuevamente.");
      setCargando(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.18em] text-orion uppercase">
          Acceso institucional
        </p>
        <h1 className="mt-2 text-2xl font-bold text-orion-dark">Ingresar a ORIÓN</h1>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          Usa tu cuenta institucional. El rol y el acceso se validan en el servidor.
        </p>
      </div>

      <button
        type="button"
        onClick={ingresarConGoogle}
        disabled={cargando}
        className="flex w-full items-center justify-center gap-3 rounded-lg border border-orion bg-orion px-4 py-3 text-sm font-semibold text-white transition hover:bg-orion-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orion disabled:opacity-60"
      >
        <span aria-hidden className="text-base font-bold">G</span>
        {cargando ? "Conectando…" : "Ingresar con Google"}
      </button>

      <div className="flex items-center gap-3 text-[11px] text-ink-muted">
        <span className="h-px flex-1 bg-line" />
        o con tu correo corporativo
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={ingresarConCorreo} className="space-y-4">
        <label className="block text-xs font-medium text-orion">
          Correo
          <input
            type="email"
            required
            autoComplete="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-orion"
          />
        </label>
        <label className="block text-xs font-medium text-orion">
          Contraseña
          <input
            type="password"
            required
            autoComplete="current-password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-orion"
          />
        </label>
        <button
          type="submit"
          disabled={cargando}
          className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-orion transition hover:border-orion disabled:opacity-60"
        >
          Ingresar
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
          {detalle && (
            <span className="mt-1 block break-words opacity-80">Detalle: {detalle}</span>
          )}
        </p>
      )}

      <p className="border-t border-line pt-4 text-[11px] leading-5 text-ink-muted">
        ¿Olvidaste tu contraseña? Solicítala a administración. Si tu cuenta no
        está aprovisionada, contacta al administrador antes de intentar ingresar.
      </p>
    </div>
  );
}
