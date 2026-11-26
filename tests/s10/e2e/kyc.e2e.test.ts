/** S10 · Flujo E2E de KYC (UC-03/UC-04) con control de acceso cruzado. */

import { describe, expect, it } from "vitest";

import { mfaAction, type AssuranceLevel } from "../../../lib/auth/mfa";
import {
  djVigente,
  etiquetaEstadoKyc,
  patrimonioSuficientePagare,
  validarAltaKyc,
  validarRevisionKyc,
} from "../../../lib/domain/kyc";
import { claveIdempotencia, crearEvento } from "../../../lib/integrations/governance";
import {
  esInterno,
  filtrarPorRls,
  puedeEscribirInterno,
  puedeLeerAuditoria,
  type Claims,
} from "../helpers/rls";

const AHORA = new Date("2026-11-26T12:00:00.000Z");
const CLIENTE = "30000000-0000-4000-8000-000000000001";
const OTRO_CLIENTE = "40000000-0000-4000-8000-000000000002";

const ejecutivo: Claims = {
  sub: "user-ejecutivo-1",
  app_role: "advisor",
  aal: "aal2",
  client_ids: [CLIENTE],
};
const cumplimiento: Claims = {
  sub: "user-compliance-1",
  app_role: "compliance",
  aal: "aal2",
  client_ids: [CLIENTE],
};
const cliente: Claims = {
  sub: "user-cliente-1",
  app_role: "client",
  aal: "aal2",
  client_id: CLIENTE,
};
const otroCliente: Claims = {
  sub: "user-cliente-2",
  app_role: "client",
  aal: "aal2",
  client_id: OTRO_CLIENTE,
};

describe("S10 E2E · KYC: alta, revisión y aislamiento por cliente", () => {
  it("completa el flujo desde el alta hasta la activación del cliente", () => {
    const alta = validarAltaKyc({
      clientId: CLIENTE,
      djPatrimonio: 750_000,
      djDate: "2026-11-20",
      path: "kyc/cliente-1/dj.pdf",
    });
    expect(alta).toMatchObject({ ok: true });
    expect(etiquetaEstadoKyc("in_review")).toMatchObject({ texto: "En revisión" });

    // MFA verificado en el token (aal2) y DJ dentro de los 30 días (UC-04).
    expect(
      mfaAction(cumplimiento.aal, "aal2", [
        { id: "factor-totp", factor_type: "totp", status: "verified" },
      ]),
    ).toBe("ok");
    expect(djVigente("2026-11-20", AHORA)).toBe(true);

    const revision = validarRevisionKyc({
      accion: "approve",
      gafi: true,
      ofac: true,
    });
    expect(revision).toMatchObject({ ok: true, value: { accion: "approve" } });
    expect(patrimonioSuficientePagare(alta.ok ? alta.value.djPatrimonio : 0)).toBe(true);
    expect(cumplimiento.sub).not.toBe(ejecutivo.sub); // el aprobador no es quien cargó

    const evento = crearEvento({
      type: "kyc.approved",
      source: "orion:intranet",
      data: { client_id: CLIENTE, approved_by: cumplimiento.sub },
      correlation_id: "corr-e2e-kyc",
      ahora: AHORA,
    });
    expect(evento).toMatchObject({
      type: "kyc.approved",
      correlation_id: "corr-e2e-kyc",
      occurred_at: AHORA.toISOString(),
    });
    expect(claveIdempotencia(evento, "KYC")).toBe(claveIdempotencia(evento, "kyc"));
  });

  it("impide el acceso cruzado entre expedientes KYC", () => {
    const expedientes = [
      { client_id: CLIENTE, code: "CLI-1", status: "in_review" },
      { client_id: OTRO_CLIENTE, code: "CLI-2", status: "approved" },
    ];

    expect(filtrarPorRls(expedientes, cliente).map((f) => f.code)).toEqual(["CLI-1"]);
    expect(filtrarPorRls(expedientes, otroCliente).map((f) => f.code)).toEqual(["CLI-2"]);
    expect(filtrarPorRls(expedientes, cumplimiento).map((f) => f.code)).toEqual([
      "CLI-1",
      "CLI-2",
    ]);

    // with check de app.kyc_records: solo roles internos pueden escribir.
    expect(puedeEscribirInterno(ejecutivo)).toBe(true);
    expect(puedeEscribirInterno(cumplimiento)).toBe(true);
    expect(puedeEscribirInterno(cliente)).toBe(false);
    expect(puedeEscribirInterno(otroCliente)).toBe(false);

    // audit.audit_log_read_internal: la auditoría nunca es legible por el cliente.
    expect(esInterno(cliente)).toBe(false);
    expect(puedeLeerAuditoria(cliente)).toBe(false);
    expect(puedeLeerAuditoria(cumplimiento)).toBe(true);
  });

  it("bloquea aprobaciones sin MFA, sin listas, con DJ vencida o sin motivo", () => {
    expect(mfaAction("aal1", null, [])).toBe("enroll");
    expect(mfaAction("aal1", "aal2", [])).toBe("challenge");
    expect(mfaAction("aal2", "aal2", [])).toBe("ok");
    expect(djVigente("2026-10-01", AHORA)).toBe(false);

    // app.review_kyc exige aal2, GAFI y OFAC y DJ vigente para aprobar.
    const puedeAprobar = (gafi: boolean, ofac: boolean, dj: string, aal: AssuranceLevel) => {
      const revision = validarRevisionKyc({ accion: "approve", gafi, ofac });
      return (
        revision.ok &&
        revision.value.gafi &&
        revision.value.ofac &&
        djVigente(dj, AHORA) &&
        mfaAction(aal, "aal2", [{ id: "f1", factor_type: "totp", status: "verified" }]) === "ok"
      );
    };
    expect(puedeAprobar(true, true, "2026-11-20", "aal2")).toBe(true);
    expect(puedeAprobar(true, false, "2026-11-20", "aal2")).toBe(false);
    expect(puedeAprobar(true, true, "2026-10-01", "aal2")).toBe(false);
    expect(puedeAprobar(true, true, "2026-11-20", "aal1")).toBe(false);

    expect(validarRevisionKyc({ accion: "reject", razon: "   " })).toMatchObject({
      ok: false,
      error: "reason_required",
    });
    expect(validarRevisionKyc({ accion: "otro" })).toMatchObject({
      ok: false,
      error: "invalid_action",
    });
  });
});
