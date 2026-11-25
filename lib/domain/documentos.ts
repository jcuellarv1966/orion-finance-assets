/** Validación y presentación del gestor documental (P-01 a P-04).
 *  Las reglas de escritura se replican en app.register_document (BD). */

export const KIND_DOCUMENTO = [
  "identity",
  "proof_of_address",
  "dj_patrimony",
  "mandate",
  "statement",
  "pagare",
] as const;

export type KindDocumento = (typeof KIND_DOCUMENTO)[number];

/** Tipos admitidos por el bucket `orion-documents` (50 MB). */
export const MIME_PERMITIDO = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export function esMimePermitido(mime: string): boolean {
  return (MIME_PERMITIDO as readonly string[]).includes(mime);
}

export type RegistroDocumento = { kind: KindDocumento; path: string };

export type ResultadoValidacion =
  | { ok: true; value: RegistroDocumento }
  | { ok: false; error: string; message: string };

export type FilaDocumento = {
  id: string;
  kind: string;
  path: string;
  version: number;
  approved: boolean;
  approved_at: string | null;
  created_at: string;
};

export type DocumentoAgrupado = {
  id: string;
  path: string;
  kind: string;
  version: number;
  versiones: number;
  aprobado: boolean;
};

function esKind(valor: unknown): valor is KindDocumento {
  return typeof valor === "string" && (KIND_DOCUMENTO as readonly string[]).includes(valor);
}

export function validarRegistroDocumento(payload: unknown): ResultadoValidacion {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return { ok: false, error: "invalid_payload", message: "Solicitud no válida." };
  }

  const datos = payload as Record<string, unknown>;
  const kind = datos.kind;
  if (!esKind(kind)) {
    return { ok: false, error: "invalid_kind", message: "Tipo de documento no válido." };
  }

  const path = typeof datos.path === "string" ? datos.path.trim() : "";
  if (
    path.length === 0 ||
    path.length > 512 ||
    !/^[A-Za-z0-9._/-]+$/.test(path) ||
    path.includes("..")
  ) {
    return { ok: false, error: "invalid_path", message: "Ruta de documento no válida." };
  }

  return { ok: true, value: { kind, path } };
}

export function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    valor,
  );
}

/** Agrupa las versiones de cada ruta y conserva la más reciente. */
export function agruparPorRuta(filas: readonly FilaDocumento[]): DocumentoAgrupado[] {
  const grupos = new Map<string, DocumentoAgrupado>();

  for (const fila of filas) {
    const actual = grupos.get(fila.path);
    if (!actual) {
      grupos.set(fila.path, {
        id: fila.id,
        path: fila.path,
        kind: fila.kind,
        version: fila.version,
        versiones: 1,
        aprobado: fila.approved,
      });
      continue;
    }
    actual.versiones += 1;
    if (fila.version > actual.version) {
      actual.id = fila.id;
      actual.version = fila.version;
      actual.kind = fila.kind;
      actual.aprobado = fila.approved;
    }
  }

  return [...grupos.values()].sort((a, b) => a.path.localeCompare(b.path));
}

export function etiquetaKind(kind: string): string {
  const nombres: Record<string, string> = {
    identity: "Identidad",
    proof_of_address: "Domicilio",
    dj_patrimony: "DJ patrimonio",
    mandate: "Mandato",
    statement: "Estado de cuenta",
    pagare: "Pagaré",
  };
  return nombres[kind] ?? kind;
}
