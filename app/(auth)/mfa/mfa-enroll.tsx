"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";

type Factor = { id: string; friendly_name?: string };
type EnrollData = {
  id: string;
  totp?: { qr_code?: string; secret?: string; uri?: string };
};

type Props = { next: string };

export function MfaEnroll({ next }: Props) {
  const router = useRouter();
  const [enroll, setEnroll] = useState<EnrollData | null>(null);
  const [factor, setFactor] = useState<Factor | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const iniciado = useRef(false);

  useEffect(() => {
    // StrictMode ejecuta el efecto dos veces en desarrollo: un solo enrollment.
    if (iniciado.current) return;
    iniciado.current = true;
    (async () => {
      try {
        const supabase = createClient();

        // `listFactors()` solo devuelve factores verificados; `getUser()` sí
        // expone los pendientes que dejó un enrolamiento interrumpido.
        const { data: userData } = await supabase.auth.getUser();
        for (const factor of userData?.user?.factors ?? []) {
          if (factor.factor_type === "totp" && factor.status !== "verified") {
            await supabase.auth.mfa.unenroll({ factorId: factor.id });
          }
        }

        const { data, error } = await supabase.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "ORIÓN TOTP",
        });
        if (error || !data) {
          setError(
            `No se pudo generar el segundo factor. Detalle: ${error?.message ?? "sin datos"}`,
          );
        } else {
          setEnroll(data as EnrollData);
          setFactor({ id: data.id, friendly_name: "ORIÓN TOTP" });
        }
      } catch (causa) {
        const mensaje = causa instanceof Error ? causa.message : String(causa);
        console.error("[ORION] mfa.enroll", causa);
        setError(`No se pudo generar el segundo factor. Detalle: ${mensaje}`);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  async function verificar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const supabase = createClient();
      if (!factor) throw new Error("factor ausente");
      const challenge = await supabase.auth.mfa.challenge({ factorId: factor.id });
      if (challenge.error || !challenge.data) throw new Error("challenge");
      const result = await supabase.auth.mfa.verify({
        factorId: factor.id,
        challengeId: challenge.data.id,
        code: code.trim(),
      });
      if (result.error) {
        setError("Código inválido o vencido. Verifica tu aplicación de autenticación.");
        setCargando(false);
        return;
      }
      router.replace(next);
    } catch {
      setError("No se pudo verificar el código. Intenta nuevamente.");
      setCargando(false);
    }
  }

  // auth-js devuelve `data:image/svg+xml;utf-8,<svg…>`; el SVG sin codificar
  // contiene `#` y otros caracteres que rompen la URL en el navegador.
  const qrRaw = enroll?.totp?.qr_code;
  const QR_PREFIX = "data:image/svg+xml;utf-8,";
  const qr = qrRaw?.startsWith(QR_PREFIX)
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrRaw.slice(QR_PREFIX.length))}`
    : qrRaw;

  return (
    <div className="space-y-5">
      <div>
        <p className="inline-flex items-center gap-2 text-sm font-semibold tracking-[0.18em] text-orion uppercase">
          <ShieldCheck size={16} aria-hidden="true" />
          Paso 1 de 2 · Verificación en dos pasos
        </p>
        <h1 className="mt-2 text-2xl font-bold text-orion-dark">Activa tu segundo factor</h1>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          Escanea el código con una aplicación TOTP y confirma con el código de 6 dígitos.
          Este paso es obligatorio para acceder a la intranet y la extranet.
        </p>
      </div>

      {cargando && <p className="text-sm text-ink-muted">Generando código…</p>}

      {qr && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-surface p-4">
          <Image
            src={qr}
            alt="Código QR para enrolar el factor TOTP"
            width={160}
            height={160}
            unoptimized
            className="h-40 w-40 rounded-lg bg-white object-contain"
          />
          <code className="break-all text-center text-sm text-ink-muted">
            {enroll?.totp?.secret}
          </code>
        </div>
      )}

      {factor && (
        <form onSubmit={verificar} className="space-y-4">
          <div>
            <Label htmlFor="mfa-enroll-codigo">Código de verificación</Label>
            <Input
              id="mfa-enroll-codigo"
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
            Confirmar y continuar
          </Button>
        </form>
      )}

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
