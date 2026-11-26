"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";

type Props = { factorId: string; next: string };

export function MfaChallenge({ factorId, next }: Props) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function verificar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCargando(true);
    setError(null);
    setDetalle(null);
    try {
      const supabase = createClient();
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error || !challenge.data) throw new Error("challenge");
      const result = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code: code.trim(),
      });
      if (result.error) {
        setError("Código inválido o vencido. Genera uno nuevo e inténtalo.");
        setDetalle(result.error.message);
        setCode("");
        setCargando(false);
        return;
      }
      router.replace(next);
    } catch (causa) {
      const mensaje = causa instanceof Error ? causa.message : String(causa);
      setError("No se pudo verificar el código. Intenta nuevamente.");
      setDetalle(mensaje);
      setCode("");
      setCargando(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="inline-flex items-center gap-2 text-sm font-semibold tracking-[0.18em] text-orion uppercase">
          <ShieldCheck size={16} aria-hidden="true" />
          Paso 2 de 2 · Verificación en dos pasos
        </p>
        <h1 className="mt-2 text-2xl font-bold text-orion-dark">Confirma tu identidad</h1>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          Ingresa el código de 6 dígitos de tu aplicación de autenticación para
          continuar. La sesión se eleva a nivel aal2.
        </p>
      </div>

      <form onSubmit={verificar} className="space-y-4">
        <div>
          <Label htmlFor="mfa-codigo">Código TOTP</Label>
          <Input
            id="mfa-codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="text-center text-lg tracking-[0.4em]"
            placeholder="000000"
          />
        </div>
        <Button type="submit" disabled={cargando} className="w-full">
          Verificar y continuar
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
            {detalle ? (
              <span className="mt-1 block break-words opacity-80">Detalle: {detalle}</span>
            ) : null}
          </span>
        </p>
      )}
    </div>
  );
}
