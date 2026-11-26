// ORIÓN · Sprint 10 · prueba de carga ligera (Node 20+ sin dependencias).
// Criterio del plan: 83 clientes, 26 concurrentes, latencia p95 <= 3000 ms.
// Uso: BASE_URL=http://127.0.0.1:3100 node scripts/s10_load_test.mjs
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3100";
const CLIENTS = Number(process.env.CLIENTS ?? 83);
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 26);
const LIMITE_MS = Number(process.env.LIMITE_MS ?? 3000);
const PATHS = [
  "/",
  "/seminarios",
  "/educacion",
  "/legal",
  "/api/health",
  "/extranet/estados", // guarda de autenticación; reporte real requiere sesión
];

const pendientes = Array.from({ length: CLIENTS }, (_, i) => i);
const latencias = [];
let errores = 0;
const porRuta = {};

async function worker() {
  while (pendientes.length) {
    const id = pendientes.shift();
    const ruta = PATHS[id % PATHS.length];
    const inicio = performance.now();
    try {
      const respuesta = await fetch(`${BASE}${ruta}`, { redirect: "manual" });
      await respuesta.arrayBuffer();
      if (!respuesta.ok && respuesta.status !== 303) errores += 1;
    } catch {
      errores += 1;
    }
    const ms = performance.now() - inicio;
    latencias.push(ms);
    (porRuta[ruta] ??= []).push(ms);
  }
}

const inicioTotal = performance.now();
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, CLIENTS) }, () => worker()));
latencias.sort((a, b) => a - b);
const percentil = (q) => latencias[Math.floor((latencias.length - 1) * q)] ?? 0;
const resumen = {
  base: BASE,
  clientes: CLIENTS,
  concurrencia: CONCURRENCY,
  peticiones: latencias.length,
  errores,
  p50_ms: Math.round(percentil(0.5)),
  p95_ms: Math.round(percentil(0.95)),
  max_ms: Math.round(latencias.at(-1) ?? 0),
  duracion_ms: Math.round(performance.now() - inicioTotal),
  limite_ms: LIMITE_MS,
  por_ruta: Object.fromEntries(
    Object.entries(porRuta).map(([ruta, valores]) => {
      valores.sort((a, b) => a - b);
      return [ruta, { p95_ms: Math.round(valores[Math.floor((valores.length - 1) * 0.95)] ?? 0) }];
    }),
  ),
};
console.log(JSON.stringify(resumen, null, 2));
if (errores > 0 || resumen.p95_ms > LIMITE_MS) process.exit(1);
