import fs from 'node:fs';
import { chromium } from 'playwright';

// La sesión se toma de cookies.json; no se genera un JWT en este script.
const cookiesSesion = JSON.parse(fs.readFileSync('scripts/tutorial/cookies.json', 'utf8'));

const rutas = [
  ['public-inicio', '/'],
  ['public-institucional', '/institucional'],
  ['public-educacion', '/educacion'],
  ['public-seminarios', '/seminarios'],
  ['public-legal', '/legal'],
  ['login', '/login'],
  ['intranet-panel', '/intranet'],
  ['intranet-cumplimiento', '/intranet/cumplimiento'],
  ['intranet-operaciones', '/intranet/operaciones'],
  ['intranet-documentos', '/intranet/documentos'],
  ['intranet-tesoreria', '/intranet/tesoreria'],
  ['extranet-inicio', '/extranet'],
  ['extranet-cartera', '/extranet/cartera'],
  ['extranet-estados', '/extranet/estados'],
  ['extranet-documentos', '/extranet/documentos'],
  ['extranet-pagares', '/extranet/pagares'],
  ['extranet-soporte', '/extranet/soporte'],
  ['extranet-firma', '/extranet/documentos/firma'],
];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await context.addCookies(cookiesSesion.map((c) => ({
  name: c.name, value: c.value, url: 'http://127.0.0.1:3000',
})));
const page = await context.newPage();
// /login debe capturarse sin sesión: con un JWT autenticado la guarda redirige a /portal.
const paginaPublica = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
for (const [nombre, ruta] of rutas) {
  const destino = ruta === '/login' ? paginaPublica : page;
  // El cliente Supabase limpia la cookie al cargar cada pantalla; se reinyecta.
  if (ruta !== '/login') {
    await context.addCookies(cookiesSesion.map((c) => ({
      name: c.name, value: c.value, url: 'http://127.0.0.1:3000',
    })));
  }
  const respuesta = await destino.goto('http://127.0.0.1:3000' + ruta, {
    waitUntil: 'domcontentloaded',
    timeout: 20000,
  });
  await destino.waitForTimeout(700);
  await destino.screenshot({ path: `scripts/tutorial/screens/${nombre}.png`, fullPage: false });
  console.log(nombre, respuesta?.status(), new URL(destino.url()).pathname);
}
await browser.close();
