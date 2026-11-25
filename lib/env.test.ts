import { describe, expect, it } from "vitest";
import { isServerOnlyKey, readPublicEnv } from "./env";

describe("readPublicEnv", () => {
  it("devuelve la URL y la clave pública configuradas", () => {
    expect(
      readPublicEnv({
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:8000",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      }),
    ).toEqual({
      url: "http://127.0.0.1:8000",
      publishableKey: "sb_publishable_test",
    });
  });

  it("falla con mensaje accionable si falta configuración", () => {
    expect(() => readPublicEnv({})).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });
});

describe("isServerOnlyKey", () => {
  it("acepta secretos de servidor y rechaza variables públicas", () => {
    expect(isServerOnlyKey("sb_secret_abc")).toBe(true);
    expect(isServerOnlyKey("NEXT_PUBLIC_SUPABASE_URL")).toBe(false);
    expect(isServerOnlyKey(undefined)).toBe(false);
  });
});
