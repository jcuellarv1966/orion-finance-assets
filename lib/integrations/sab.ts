import { Client } from "ssh2";
import { parsearCsvSab, type FilaSab } from "../domain/sab";

/**
 * INT-05 · Descarga automática del extracto SAB (SFTP o API HTTP) e importación
 * idempotente. Las credenciales solo viven en el VPS; nunca se versionan.
 */

export type SabConfig = {
  modo: "sftp" | "http";
  host?: string;
  port: number;
  user?: string;
  password?: string;
  privateKey?: string;
  remotePath?: string;
  apiUrl?: string;
  apiToken?: string;
};

export function leerConfigSab(env: Record<string, string | undefined> = process.env): SabConfig {
  const apiUrl = env.SAB_API_URL?.trim();
  if (apiUrl) {
    return { modo: "http", apiUrl, apiToken: env.SAB_API_TOKEN?.trim(), port: 443 };
  }
  return {
    modo: "sftp",
    host: env.SAB_HOST?.trim(),
    port: Number(env.SAB_PORT ?? "22"),
    user: env.SAB_USER?.trim(),
    password: env.SAB_PASSWORD?.trim(),
    privateKey: env.SAB_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    remotePath: env.SAB_REMOTE_PATH?.trim(),
  };
}

export function sabConfigurado(config: SabConfig = leerConfigSab()): boolean {
  if (config.modo === "http") return Boolean(config.apiUrl);
  return Boolean(
    config.host && config.user && config.remotePath && (config.password || config.privateKey),
  );
}

export async function descargarExtracto(
  config: SabConfig,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  if (config.modo === "http") {
    const respuesta = await fetcher(config.apiUrl!, {
      headers: config.apiToken ? { Authorization: `Bearer ${config.apiToken}` } : {},
      signal: AbortSignal.timeout(20_000),
    });
    if (!respuesta.ok) throw new Error(`SAB respondió HTTP ${respuesta.status}`);
    return await respuesta.text();
  }

  return new Promise<string>((resolve, reject) => {
    const conexion = new Client();
    let contenido = "";

    conexion.on("ready", () => {
      conexion.sftp((error, sftp) => {
        if (error) {
          conexion.end();
          reject(error);
          return;
        }
        const flujo = sftp.createReadStream(config.remotePath!);
        flujo.on("data", (parte: Buffer) => {
          contenido += parte.toString("utf8");
        });
        flujo.on("error", (e: Error) => {
          conexion.end();
          reject(e);
        });
        flujo.on("close", () => {
          conexion.end();
          resolve(contenido);
        });
      });
    });
    conexion.on("error", reject);
    conexion.connect({
      host: config.host!,
      port: config.port,
      username: config.user!,
      ...(config.password
        ? { password: config.password }
        : { privateKey: config.privateKey! }),
      readyTimeout: 20_000,
    });
  });
}

export type ResultadoSincronizacion = {
  ok: boolean;
  filas: number;
  errores: string[];
  mensaje?: string;
  omitido?: boolean;
};

export async function sincronizarSab(
  config: SabConfig,
  importador: (filas: FilaSab[]) => Promise<{ procesadas: number; errores: string[] }>,
  descargar: (config: SabConfig) => Promise<string> = descargarExtracto,
): Promise<ResultadoSincronizacion> {
  if (!sabConfigurado(config)) {
    return {
      ok: true,
      filas: 0,
      errores: [],
      omitido: true,
      mensaje: "Credenciales SAB no configuradas: se omite la descarga.",
    };
  }

  const csv = await descargar(config);
  const parseo = parsearCsvSab(csv);
  if (!parseo.ok) {
    return { ok: false, filas: 0, errores: [], mensaje: parseo.message };
  }

  const importacion = await importador(parseo.filas);
  return {
    ok: true,
    filas: importacion.procesadas,
    errores: importacion.errores,
  };
}
