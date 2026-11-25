import { safeNextPath } from "./redirect";

export type GuardInput = {
  pathname: string;
  next: string | null;
  autenticado: boolean;
  aal: string | null;
};

const RUTAS_PRIVADAS = ["/intranet", "/extranet", "/portal"];

export function esRutaPrivada(pathname: string): boolean {
  return RUTAS_PRIVADAS.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`),
  );
}

/**
 * Decide la redirección de una petición según sesión y nivel de asegurance.
 * La política de seguridad exige aal2 para intranet, extranet y cuentas
 * administrativas; el gate /mfa resuelve entre enrolamiento y challenge.
 * Devuelve null cuando la petición debe continuar.
 */
export function rutaDeGuardia(input: GuardInput): string | null {
  const { pathname, autenticado, aal } = input;
  const next = safeNextPath(input.next, "/portal");

  if (esRutaPrivada(pathname)) {
    if (!autenticado) return `/login?next=${encodeURIComponent(pathname)}`;
    if (aal !== "aal2") return `/mfa?next=${encodeURIComponent(pathname)}`;
    return null;
  }

  if (pathname === "/mfa") {
    if (!autenticado) return "/login";
    if (aal === "aal2") return next;
    return null;
  }

  if (pathname === "/login" && autenticado) {
    const destino = input.next ? next : "/portal";
    return aal === "aal2" ? destino : `/mfa?next=${encodeURIComponent(destino)}`;
  }

  return null;
}
