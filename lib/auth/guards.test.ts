import { describe, expect, it } from "vitest";
import { esRutaPrivada, rutaDeGuardia } from "./guards";

describe("guardas de sesión", () => {
  it("reconoce las rutas privadas y sus submódulos", () => {
    expect(esRutaPrivada("/intranet")).toBe(true);
    expect(esRutaPrivada("/extranet/cartera")).toBe(true);
    expect(esRutaPrivada("/portal")).toBe(true);
    expect(esRutaPrivada("/login")).toBe(false);
    expect(esRutaPrivada("/")).toBe(false);
  });

  it("envía a login a un visitante que pide una ruta privada", () => {
    expect(
      rutaDeGuardia({
        pathname: "/intranet/cumplimiento",
        next: "/intranet/cumplimiento",
        autenticado: false,
        aal: null,
      }),
    ).toBe("/login?next=%2Fintranet%2Fcumplimiento");
  });

  it("envía al gate MFA a un usuario autenticado con aal1", () => {
    expect(
      rutaDeGuardia({
        pathname: "/extranet/cartera",
        next: "/extranet/cartera",
        autenticado: true,
        aal: "aal1",
      }),
    ).toBe("/mfa?next=%2Fextranet%2Fcartera");
  });

  it("permite el paso cuando la sesión tiene aal2", () => {
    expect(
      rutaDeGuardia({
        pathname: "/intranet",
        next: "/intranet",
        autenticado: true,
        aal: "aal2",
      }),
    ).toBeNull();
  });

  it("cierra el ciclo del gate MFA sin bucle", () => {
    expect(
      rutaDeGuardia({
        pathname: "/mfa",
        next: "/intranet",
        autenticado: false,
        aal: null,
      }),
    ).toBe("/login");
    expect(
      rutaDeGuardia({
        pathname: "/mfa",
        next: "/intranet",
        autenticado: true,
        aal: "aal2",
      }),
    ).toBe("/intranet");
  });

  it("no deja al usuario autenticado en la pantalla de login", () => {
    expect(
      rutaDeGuardia({
        pathname: "/login",
        next: null,
        autenticado: true,
        aal: "aal1",
      }),
    ).toBe("/mfa?next=%2Fportal");
  });

  it("no aplica guardas a rutas públicas ni al health check", () => {
    for (const pathname of ["/", "/api/health", "/auth/callback", "/auth/logout"]) {
      expect(
        rutaDeGuardia({
          pathname,
          next: null,
          autenticado: false,
          aal: null,
        }),
      ).toBeNull();
    }
  });
});
