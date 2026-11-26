import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** S10 · WCAG 2.2 SC 1.4.3 / 1.4.11: los tokens se leen del CSS real, no se duplican. */
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "app");
const css = readFileSync(join(appDir, "globals.css"), "utf8");

function listarTsx(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) return listarTsx(ruta);
    return entrada.isFile() && ruta.endsWith(".tsx") ? [ruta] : [];
  });
}

const tsx = listarTsx(appDir);
const fuentes = new Map(tsx.map((ruta) => [ruta, readFileSync(ruta, "utf8")]));
const deApp = (ruta: string) => relative(appDir, ruta);

function token(nombre: string): string {
  const coincidencia = css.match(
    new RegExp(`--color-${nombre}\\s*:\\s*(#[0-9a-fA-F]{6})`),
  );
  expect(coincidencia, `--color-${nombre} no encontrado en app/globals.css`).not.toBeNull();
  return coincidencia![1].toLowerCase();
}

function canales(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
}

/** Luminancia relativa WCAG (sRGB → lineal → Rec. 709). */
function luminancia(hex: string): number {
  const [r, g, b] = canales(hex).map((c) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(primerColor: string, segundoColor: string): number {
  const a = luminancia(primerColor);
  const b = luminancia(segundoColor);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const BLANCO = "#ffffff";
const SUPERFICIE = token("surface");
// Colores por defecto de Tailwind v4 referenciados en los TSX (no son tokens @theme).
const TAILWIND = {
  amber50: "#fffbeb",
  amber700: "#b45309",
  amber800: "#92400e",
  emerald50: "#ecfdf5",
  emerald700: "#047857",
  red50: "#fef2f2",
  red700: "#b91c1c",
};

describe("S10 · contraste de tokens WCAG 2.2 (SC 1.4.3)", () => {
  const textoNormal: [string, string, string][] = [
    ["cobalto sobre blanco", token("orion"), BLANCO],
    ["cobalto sobre superficie", token("orion"), SUPERFICIE],
    ["cobalto oscuro sobre blanco", token("orion-dark"), BLANCO],
    ["texto secundario sobre blanco", token("ink-muted"), BLANCO],
    ["texto secundario sobre superficie", token("ink-muted"), SUPERFICIE],
    ["blanco sobre cobalto (botones)", BLANCO, token("orion")],
    ["blanco sobre cobalto oscuro", BLANCO, token("orion-dark")],
    ["texto base del body sobre blanco", css.match(/body\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/)![1], BLANCO],
    ["ámbar 800 sobre ámbar 50 (avisos)", TAILWIND.amber800, TAILWIND.amber50],
    ["ámbar 700 sobre ámbar 50 (estados)", TAILWIND.amber700, TAILWIND.amber50],
    ["verde 700 sobre verde 50 (estados)", TAILWIND.emerald700, TAILWIND.emerald50],
    ["rojo 700 sobre rojo 50 (errores)", TAILWIND.red700, TAILWIND.red50],
  ];

  for (const [descripcion, texto, fondo] of textoNormal) {
    it(`${descripcion} ≥ 4.5:1`, () => {
      expect(contraste(texto, fondo)).toBeGreaterThanOrEqual(4.5);
    });
  }

  const textoGrande: [string, string, string][] = [
    ["azul claro sobre cobalto oscuro", token("orion-light"), token("orion-dark")],
    ["cobalto sobre superficie", token("orion"), SUPERFICIE],
  ];

  for (const [descripcion, texto, fondo] of textoGrande) {
    it(`texto grande ${descripcion} ≥ 3:1`, () => {
      expect(contraste(texto, fondo)).toBeGreaterThanOrEqual(3);
    });
  }

  it("el azul claro no se usa como texto sobre fondos claros (2.62:1)", () => {
    expect(contraste(token("orion-light"), BLANCO)).toBeLessThan(4.5);
    for (const [ruta, fuente] of fuentes) {
      expect(fuente.includes("text-orion-light"), `text-orion-light en ${deApp(ruta)}`).toBe(
        false,
      );
    }
  });
});

describe("S10 · contraste no textual y foco (SC 1.4.11 / 2.4.11)", () => {
  it("el borde de los campos alcanza 3:1 sobre blanco y superficie", () => {
    expect(contraste(token("field-border"), BLANCO)).toBeGreaterThanOrEqual(3);
    expect(contraste(token("field-border"), SUPERFICIE)).toBeGreaterThanOrEqual(3);
  });

  it("el anillo de foco cobalto alcanza 3:1 sobre blanco y superficie", () => {
    expect(contraste(token("orion"), BLANCO)).toBeGreaterThanOrEqual(3);
    expect(contraste(token("orion"), SUPERFICIE)).toBeGreaterThanOrEqual(3);
  });

  it("define :focus-visible global y no suprime el contorno en los TSX", () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-orion\)/);
    for (const [ruta, fuente] of fuentes) {
      expect(fuente.includes("outline-none"), `outline-none en ${deApp(ruta)}`).toBe(false);
    }
  });
});

describe("S10 · verificaciones estáticas sobre app/", () => {
  it("el layout raíz declara lang=\"es\"", () => {
    expect(fuentes.get(join(appDir, "layout.tsx"))).toMatch(/<html[^>]*\blang="es"/);
  });

  it("incluye un skip link que apunta al contenido principal de cada layout", () => {
    const raiz = fuentes.get(join(appDir, "layout.tsx"))!;
    expect(raiz).toMatch(/href="#contenido-principal"/);
    expect(raiz).toMatch(/Saltar al contenido principal/);
    for (const layout of [
      "(auth)/layout.tsx",
      "(portal)/layout.tsx",
      "(public)/layout.tsx",
    ]) {
      expect(fuentes.get(join(appDir, layout)), layout).toMatch(/id="contenido-principal"/);
    }
  });

  it("todos los formularios tienen etiquetas <label>", () => {
    const formularios = tsx.filter((ruta) => (fuentes.get(ruta) ?? "").includes("<form"));
    expect(formularios.length).toBeGreaterThan(0);
    for (const ruta of formularios) {
      expect(fuentes.get(ruta), deApp(ruta)).toMatch(/<(?:label|Label)[\s>]/);
    }
  });

  it("los controles críticos exponen aria-* y los estados usan role", () => {
    const criticosAria = [
      "(auth)/login/login-form.tsx",
      "(public)/educacion/biblioteca.tsx",
      "(public)/seminarios/registration-form.tsx",
      "(portal)/extranet/soporte/formulario-ticket.tsx",
      "(portal)/intranet/cumplimiento/gestor-kyc.tsx",
      "(portal)/intranet/documentos/gestor-documentos.tsx",
      "(portal)/intranet/operaciones/aprobador-cierres.tsx",
      "(portal)/intranet/operaciones/importador-sab.tsx",
    ];
    for (const relativo of criticosAria) {
      expect(fuentes.get(join(appDir, relativo)), relativo).toMatch(
        /aria-(label|live|pressed|hidden|describedby)/,
      );
    }
    const criticosEstado = [
      "(auth)/login/login-form.tsx",
      "(auth)/mfa/mfa-challenge.tsx",
      "(auth)/mfa/mfa-enroll.tsx",
      "(portal)/extranet/documentos/descarga-documento.tsx",
      "(portal)/extranet/soporte/formulario-ticket.tsx",
      "(portal)/intranet/cumplimiento/gestor-kyc.tsx",
      "(portal)/intranet/documentos/gestor-documentos.tsx",
      "(portal)/intranet/operaciones/aprobador-cierres.tsx",
      "(portal)/intranet/operaciones/importador-sab.tsx",
    ];
    for (const relativo of criticosEstado) {
      expect(fuentes.get(join(appDir, relativo)), relativo).toMatch(
        /role=("(?:alert|status)"|\{[^}]*"(?:alert|status)"[^}]*\})/,
      );
    }
  });

  it("las tablas tienen caption y encabezados con scope=\"col\"", () => {
    const conTabla = tsx.filter((ruta) => /<table[\s>]/.test(fuentes.get(ruta) ?? ""));
    expect(conTabla.length).toBeGreaterThan(0);
    for (const ruta of conTabla) {
      const fuente = fuentes.get(ruta)!;
      expect(fuente, deApp(ruta)).toMatch(/<caption[\s>]/);
      const th = (fuente.match(/<th[\s>]/g) ?? []).length;
      const scope = (fuente.match(/scope="col"/g) ?? []).length;
      expect(scope, `${deApp(ruta)}: ${scope} scope / ${th} th`).toBeGreaterThanOrEqual(th);
    }
  });

  it("la biblioteca no salta de h1 a h3", () => {
    expect(fuentes.get(join(appDir, "(public)/educacion/biblioteca.tsx"))).not.toMatch(
      /<h3[\s>]/,
    );
  });
});
