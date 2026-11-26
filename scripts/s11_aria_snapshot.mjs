import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const BASE = "https://orion-web-0db515-62-72-8-25.sslip.io";
const RUTAS = ["/", "/login", "/institucional", "/educacion/biblioteca"];

const navegador = await chromium.launch({ channel: "chrome", headless: true });
const resultados = {};

for (const ruta of RUTAS) {
  const pagina = await navegador.newPage();
  await pagina.goto(BASE + ruta, { waitUntil: "networkidle" });
  const snapshot = await pagina.locator("body").ariaSnapshot();
  const textboxes = snapshot.split("\n").filter((l) => l.includes("textbox"));
  resultados[ruta] = {
    alertas: (snapshot.match(/^\s*- alert/gm) || []).length,
    cuadrosDeTexto: textboxes.length,
    cuadrosSinNombre: textboxes.filter((l) => !/textbox\s+"/.test(l)).length,
    tablas: (snapshot.match(/^\s*- table/gm) || []).length,
    encabezados: (snapshot.match(/^\s*- heading "/gm) || []).length,
    snapshot: snapshot.slice(0, 4000),
  };
  await pagina.close();
}

await navegador.close();
writeFileSync("docs/evidencia/s11_aria_snapshot.json", JSON.stringify({ fecha: new Date().toISOString(), resultados }, null, 2));
console.log(JSON.stringify(Object.fromEntries(Object.entries(resultados).map(([k, v]) => [k, { ...v, snapshot: undefined }])), null, 2));
