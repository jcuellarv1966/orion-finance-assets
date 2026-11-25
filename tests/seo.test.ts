import { afterEach, describe, expect, it, vi } from "vitest";
import robots, { baseUrl } from "../app/robots";
import sitemap from "../app/sitemap";

afterEach(() => vi.unstubAllEnvs());

describe("S3-11 · indexación pública", () => {
  it("permite el sitio público y bloquea las zonas privadas", () => {
    const r = robots();
    const reglas = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(reglas.allow).toBe("/");
    expect(reglas.disallow).toEqual([
      "/login",
      "/mfa",
      "/auth/",
      "/portal/",
      "/intranet/",
      "/extranet/",
      "/api/",
    ]);
  });

  it("publica un sitemap solo con las cinco páginas públicas", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://orion.example/");
    expect(baseUrl()).toBe("https://orion.example");
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toEqual([
      "https://orion.example/",
      "https://orion.example/institucional",
      "https://orion.example/educacion",
      "https://orion.example/seminarios",
      "https://orion.example/legal",
    ]);
    expect(urls.some((u) => /login|portal|intranet|extranet|api/.test(u))).toBe(false);
    expect(robots().sitemap).toBe("https://orion.example/sitemap.xml");
  });
});
