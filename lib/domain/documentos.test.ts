import { describe, expect, it } from "vitest";
import {
  agruparPorRuta,
  esMimePermitido,
  esUuid,
  etiquetaKind,
  validarRegistroDocumento,
  type FilaDocumento,
} from "./documentos";

const fila = (version: number, approved = false): FilaDocumento => ({
  id: `00000000-0000-4000-8000-${String(version).padStart(12, "0")}`,
  kind: "identity",
  path: "clientes/uno/identidad.pdf",
  version,
  approved,
  approved_at: null,
  created_at: "2026-11-24T12:00:00.000Z",
});

describe("S4 · gestor documental", () => {
  it("valida tipo y ruta antes de escribir en BD", () => {
    expect(validarRegistroDocumento({ kind: "identity", path: "  clientes/a.pdf  " })).toEqual({
      ok: true,
      value: { kind: "identity", path: "clientes/a.pdf" },
    });
    expect(validarRegistroDocumento({ kind: "otro", path: "a.pdf" })).toMatchObject({
      ok: false,
      error: "invalid_kind",
    });
    expect(validarRegistroDocumento({ kind: "identity", path: "../secreto.pdf" })).toMatchObject({
      ok: false,
      error: "invalid_path",
    });
    expect(validarRegistroDocumento(null)).toMatchObject({ ok: false });
  });

  it("acepta solo tipos MIME permitidos por el bucket", () => {
    expect(esMimePermitido("application/pdf")).toBe(true);
    expect(esMimePermitido("application/x-msdownload")).toBe(false);
  });

  it("rechaza identificadores que no son UUID", () => {
    expect(esUuid("20000000-0000-4000-8000-000000000001")).toBe(true);
    expect(esUuid("no-uuid")).toBe(false);
  });

  it("agrupa versiones y conserva la última aprobación", () => {
    const grupos = agruparPorRuta([fila(1), fila(2, true)]);
    expect(grupos).toHaveLength(1);
    expect(grupos[0]).toMatchObject({ version: 2, versiones: 2, aprobado: true });
  });

  it("expone etiquetas legibles de los tipos de documento", () => {
    expect(etiquetaKind("proof_of_address")).toBe("Domicilio");
    expect(etiquetaKind("desconocido")).toBe("desconocido");
  });
});
