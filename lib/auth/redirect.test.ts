import { describe, expect, it } from "vitest";
import { destinoPorRol, isInternalRole, safeNextPath } from "./redirect";

describe("UC-01 · enrutamiento por rol", () => {
  it("envía a los roles internos a la intranet", () => {
    for (const role of ["admin", "compliance", "operations", "advisor"]) {
      expect(isInternalRole(role)).toBe(true);
      expect(destinoPorRol(role)).toBe("/intranet");
    }
  });

  it("envía al rol cliente a la extranet", () => {
    expect(isInternalRole("client")).toBe(false);
    expect(destinoPorRol("client")).toBe("/extranet");
    expect(destinoPorRol(null)).toBe("/extranet");
  });
});

describe("safeNextPath", () => {
  it("acepta rutas internas", () => {
    expect(safeNextPath("/intranet/cumplimiento")).toBe("/intranet/cumplimiento");
    expect(safeNextPath(null, "/portal")).toBe("/portal");
  });

  it("rechaza URLs externas y rutas con contrabarra", () => {
    expect(safeNextPath("https://malicioso.pe")).toBe("/portal");
    expect(safeNextPath("//malicioso.pe")).toBe("/portal");
    expect(safeNextPath("/\\malicioso.pe")).toBe("/portal");
    expect(safeNextPath("/portal\u0000")).toBe("/portal");
  });
});
