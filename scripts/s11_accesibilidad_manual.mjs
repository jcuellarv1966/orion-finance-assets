import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const BASE = "https://orion-web-0db515-62-72-8-25.sslip.io";
const RUTAS = ["/", "/login", "/institucional"];

const navegador = await chromium.launch({ channel: "chrome", headless: true });
const resultados = [];

for (const ruta of RUTAS) {
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 } });
  const pagina = await contexto.newPage();
  const erroresJs = [];
  pagina.on("pageerror", (e) => erroresJs.push(e.message));
  await pagina.goto(BASE + ruta, { waitUntil: "networkidle" });

  await pagina.addScriptTag({ path: axePath });
  const axe = await pagina.evaluate(
    () =>
      window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      }),
  );

  const foco = [];
  await pagina.keyboard.press("Tab");
  for (let i = 0; i < 12; i += 1) {
    const info = await pagina.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const estilo = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const encima = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return {
        etiqueta: el.tagName,
        texto: (el.textContent || "").trim().slice(0, 40),
        contorno: estilo.outlineWidth,
        obscurado: encima ? !(el === encima || el.contains(encima) || encima.contains(el)) : false,
      };
    });
    if (info) foco.push(info);
    await pagina.keyboard.press("Tab");
  }

  const reflow = {};
  for (const ancho of [640, 320, 256]) {
    await pagina.setViewportSize({ width: ancho, height: 900 });
    reflow[ancho] = await pagina.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    );
  }

  await pagina.setViewportSize({ width: 1280, height: 900 });
  await pagina.emulateMedia({ forcedColors: "active" });
  const axeForzado = await pagina.evaluate(
    () => window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } }),
  );

  resultados.push({
    ruta,
    axe: { violaciones: axe.violations.length, ids: axe.violations.map((v) => v.id) },
    teclado: {
      elementos: foco.length,
      sinContorno: foco.filter((f) => f.contorno === "0px").length,
      obscurados: foco.filter((f) => f.obscurado).length,
      skipLinkPrimerTab: (foco[0]?.texto || "").includes("Saltar al contenido"),
    },
    reflow,
    forcedColors: { violaciones: axeForzado.violations.length, ids: axeForzado.violations.map((v) => v.id) },
    erroresJs,
  });
  await contexto.close();
}

await navegador.close();
const informe = { fecha: new Date().toISOString(), herramienta: "Playwright + Chrome + axe-core", resultados };
writeFileSync("docs/evidencia/s11_accesibilidad_manual.json", JSON.stringify(informe, null, 2));
console.log(JSON.stringify(informe, null, 2));
