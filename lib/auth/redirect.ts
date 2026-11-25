export const INTERNAL_ROLES = ["admin", "compliance", "operations", "advisor"] as const;

export type InternalRole = (typeof INTERNAL_ROLES)[number];
export type UserRole = InternalRole | "client";

export function isInternalRole(role: string | null | undefined): boolean {
  return Boolean(role && (INTERNAL_ROLES as readonly string[]).includes(role));
}

/** UC-01: el rol de app_metadata define el carril de destino. */
export function destinoPorRol(role: string | null | undefined): string {
  return isInternalRole(role) ? "/intranet" : "/extranet";
}

/** Evita open redirects: solo rutas internas absolutas y sin caracteres de control. */
export function safeNextPath(
  value: string | null | undefined,
  fallback = "/portal",
): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  return value;
}
