export type AssuranceLevel = "aal1" | "aal2" | null | undefined;

export type Factor = {
  id: string;
  factor_type: string;
  status: string;
};

/** Un factor TOTP verificado habilita el challenge; los pendientes requieren enrolamiento. */
export function hasVerifiedTotpFactor(factors: readonly Factor[]): boolean {
  return factors.some(
    (factor) => factor.factor_type === "totp" && factor.status === "verified",
  );
}

/** true cuando el token actual es aal1 pero existe un segundo factor disponible. */
export function requiresMfaChallenge(
  currentLevel: AssuranceLevel,
  nextLevel: AssuranceLevel,
): boolean {
  return nextLevel === "aal2" && currentLevel !== "aal2";
}

/**
 * Política ORIÓN (RNF-02): todo acceso al portal exige aal2.
 * Devuelve la acción correcta: "ok", "challenge" o "enroll".
 */
export function mfaAction(
  currentLevel: AssuranceLevel,
  nextLevel: AssuranceLevel,
  factors: readonly Factor[] = [],
): "ok" | "challenge" | "enroll" {
  if (currentLevel === "aal2") return "ok";
  if (requiresMfaChallenge(currentLevel, nextLevel) || hasVerifiedTotpFactor(factors)) {
    return "challenge";
  }
  return "enroll";
}
