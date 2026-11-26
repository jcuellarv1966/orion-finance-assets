"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, KeyRound, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";

type Props = { next: string };

function IconoGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.82l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.89l-7.97 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** S3-01 / S14 · Acceso institucional con iconos y estados accesibles. */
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
      setError(
        "El acceso con Google requiere un contexto seguro. Abre esta página con HTTPS (o en http://localhost:3000) para continuar.",
      );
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
        <p className="inline-flex items-center gap-2 text-sm font-semibold tracking-[0.18em] text-orion uppercase">
          <ShieldCheck size={16} aria-hidden="true" />
          Acceso institucional
        </p>
        <h1 className="mt-2 text-2xl font-bold text-orion-dark">Ingresar a ORIÓN</h1>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          Usa tu cuenta institucional. El rol y el acceso se validan en el servidor.
        </p>
      </div>

      <Button
        onClick={ingresarConGoogle}
        disabled={cargando}
        icon={<IconoGoogle />}
        className="w-full"
      >
        {cargando ? "Conectando…" : "Ingresar con Google"}
      </Button>

      <div className="flex items-center gap-3 text-sm text-ink-muted">
        <span className="h-px flex-1 bg-line" />
        o con tu correo corporativo
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={ingresarConCorreo} className="space-y-4">
        <div>
          <Label htmlFor="login-correo">Correo</Label>
          <div className="relative">
            <Mail
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3.5 text-ink-muted"
            />
            <Input
              id="login-correo"
              type="email"
              required
              autoComplete="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="pl-10"
              placeholder="nombre@correo.com"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="login-clave">Contraseña</Label>
          <div className="relative">
            <LockKeyhole
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3.5 text-ink-muted"
            />
            <Input
              id="login-clave"
              type="password"
              required
              autoComplete="current-password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              className="pl-10"
              placeholder="••••••••"
            />
          </div>
        </div>
        <Button type="submit" variant="secondary" disabled={cargando} className="w-full">
          Ingresar
        </Button>
      </form>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            {error}
            {detalle && (
              <span className="mt-1 block break-words opacity-80">Detalle: {detalle}</span>
            )}
          </span>
        </p>
      )}

      <p className="flex items-start gap-2 border-t border-line pt-4 text-sm leading-6 text-ink-muted">
        <KeyRound size={16} aria-hidden="true" className="mt-1 shrink-0" />
        ¿Olvidaste tu contraseña? Solicítala a administración. Si tu cuenta no
        está aprovisionada, contacta al administrador antes de intentar ingresar.
      </p>
    </div>
  );
}
