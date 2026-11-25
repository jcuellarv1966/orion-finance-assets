import type { Metadata } from "next";
import { safeNextPath } from "@/lib/auth/redirect";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Acceso institucional" };
export const dynamic = "force-dynamic";

const MENSAJES: Record<string, string> = {
  codigo_invalido: "El enlace de acceso venció o es inválido. Intenta nuevamente.",
  no_aprovisionado:
    "Tu cuenta no está aprovisionada en ORIÓN. Contacta al administrador.",
  logout: "Cerraste sesión correctamente.",
};

type Props = {
  searchParams: Promise<{ next?: string; error?: string; logout?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const aviso =
    (params.error && MENSAJES[params.error]) ||
    (params.logout !== undefined ? MENSAJES.logout : null);
  const next = safeNextPath(params.next, "/portal");

  return (
    <div className="space-y-5">
      {aviso && (
        <p role="status" className="rounded-lg bg-surface px-3 py-2 text-xs text-orion">
          {aviso}
        </p>
      )}
      <LoginForm next={next} />
    </div>
  );
}
