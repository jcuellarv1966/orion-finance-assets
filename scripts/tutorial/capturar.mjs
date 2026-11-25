import fs from 'node:fs';
import crypto from 'node:crypto';
import { chromium } from 'playwright';

const env = {};
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  if (!l || l.startsWith('#') || !l.includes('=')) continue;
  const i = l.indexOf('=');
  env[l.slice(0, i).trim()] = l.slice(i + 1).trim();
}
const sub = 'f95faa75-cb3f-442a-bfb7-c260c74090bd';
const now = Math.floor(Date.now() / 1000);
const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
const payload = Buffer.from(JSON.stringify({
  aud: 'authenticated',
  iss: env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, '') + '/auth/v1',
  role: 'authenticated',
  sub,
  exp: now + 14400,
  iat: now,
  aal: 'aal2',
  app_role: 'admin',
  client_id: '22222222-2222-4222-8222-222222222222',
  email: 'jcuellarv1966@gmail.com',
})).toString('base64url');
const sig = crypto.createHmac('sha256', env.JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
const jwt = `${header}.${payload}.${sig}`;
const sesion = {
  access_token: jwt,
  token_type: 'bearer',
  expires_in: 14400,
  refresh_token: 'demo-refresh',
  user: { id: sub, aud: 'authenticated', role: 'authenticated', email: 'jcuellarv1966@gmail.com', app_metadata: { role: 'admin' } },
};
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
for (const [nombre, ruta] of rutas) {
  const respuesta = await page.goto('http://127.0.0.1:3000' + ruta, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
  await page.screenshot({ path: `scripts/tutorial/screens/${nombre}.png`, fullPage: false });
  console.log(nombre, respuesta.status(), new URL(page.url()).pathname);
}
await browser.close();
