import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** S10 · Verificación estática de SC 2.4.1, 2.4.7, 2.5.8 y 1.4.12 del WCAG 2.2. */
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "app");
const css = readFileSync(join(appDir, "globals.css"), "utf8");
const layout = readFileSync(join(appDir, "layout.tsx"), "utf8");

function listarTsx(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) return listarTsx(ruta);
    return entrada.isFile() && ruta.endsWith(".tsx") ? [ruta] : [];
  });
}

const fuentes = new Map(
  listarTsx(appDir).map((ruta) => [ruta, readFileSync(ruta, "utf8")] as const),
);

describe("S10 · WCAG 2.2 · verificación automatizable del checklist manual", () => {
  it("SC 2.4.1 · existe skip link y destino #contenido-principal", () => {
    expect(layout).toMatch(/href="#contenido-principal"/);
    const destinos = [...fuentes.values()].filter((f) =>
      f.includes('id="contenido-principal"'),
    );
    expect(destinos.length).toBeGreaterThan(0);
  });

  it("SC 2.4.7 · el foco visible usa outline de 2 px y no se anula con outline-none", () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px\s+solid/);
    for (const [ruta, fuente] of fuentes) {
      expect(fuente, ruta).not.toMatch(/outline-none|outline:\s*none/);
    }
  });

  it("SC 2.5.8 · objetivos interactivos de al menos 24×24 px", () => {
    expect(css).toMatch(/button[^{]*\{[^}]*min-height:\s*24px/);
    expect(css).toMatch(/button[^{]*\{[^}]*min-width:\s*24px/);
    expect(css).toMatch(/form input[^{]*\{[^}]*min-height:\s*24px/);
    expect(css).toMatch(/form select[^{]*\{[^}]*min-height:\s*24px/);
    expect(css).toMatch(/form textarea[^{]*\{[^}]*min-height:\s*24px/);
  });

  it("SC 1.4.12 · se respeta prefers-reduced-motion", () => {
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    expect(css).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
    expect(css).toMatch(/transition-duration:\s*0\.01ms\s*!important/);
  });

  it("SC 1.4.10 · el viewport no bloquea el zoom", () => {
    expect(layout).toMatch(/export const viewport:\s*Viewport/);
    expect(layout).toMatch(/width:\s*"device-width"/);
    expect(layout).toMatch(/initialScale:\s*1/);
    for (const fuente of fuentes.values()) {
      expect(fuente).not.toMatch(/user-scalable=no|maximum-scale=/);
    }
  });
});
