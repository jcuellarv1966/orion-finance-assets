import { describe, expect, it } from "vitest";
import { hasVerifiedTotpFactor, mfaAction, requiresMfaChallenge } from "./mfa";

const verified = [{ id: "f1", factor_type: "totp", status: "verified" }];
const pending = [{ id: "f2", factor_type: "totp", status: "unverified" }];

describe("RNF-02 · MFA obligatorio", () => {
  it("detecta factor TOTP verificado", () => {
    expect(hasVerifiedTotpFactor(verified)).toBe(true);
    expect(hasVerifiedTotpFactor(pending)).toBe(false);
  });

  it("requiere challenge cuando el token es aal1 y existe aal2", () => {
    expect(requiresMfaChallenge("aal1", "aal2")).toBe(true);
    expect(requiresMfaChallenge("aal2", "aal2")).toBe(false);
    expect(requiresMfaChallenge("aal1", "aal1")).toBe(false);
  });

  it("decide entre ok, challenge y enroll", () => {
    expect(mfaAction("aal2", "aal2")).toBe("ok");
    expect(mfaAction("aal1", "aal2")).toBe("challenge");
    expect(mfaAction("aal1", "aal1", verified)).toBe("challenge");
    expect(mfaAction("aal1", "aal1", pending)).toBe("enroll");
    expect(mfaAction("aal1", "aal1")).toBe("enroll");
  });
});
