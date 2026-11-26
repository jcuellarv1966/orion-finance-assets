/** S10 · Flujo E2E de pagaré (UC-07/UC-12): cálculo PDT 0617, sin pago en línea
 *  y sin acceso cruzado entre suscriptores. */

import { describe, expect, it } from "vitest";

import { patrimonioSuficientePagare } from "../../../lib/domain/kyc";
import * as moduloPagare from "../../../lib/domain/pagare";
import { calcularPagare } from "../../../lib/domain/pagare";
import {
  datosComprobanteSunat,
  retencionPdt0617,
  validarSolicitudEmision,
} from "../../../lib/domain/sunat";
import { validarSolicitudErp, datosEventoErp } from "../../../lib/domain/erp";
import {
  claveIdempotencia,
  correlationIdDesde,
  crearEvento,
  type EventoIntegracion,
} from "../../../lib/integrations/governance";
import { filtrarPorRls, type Claims } from "../helpers/rls";

const AHORA = new Date("2026-11-26T12:00:00.000Z");
const SUSCRIPTOR = "30000000-0000-4000-8000-000000000001";
const OTRO_SUSCRIPTOR = "40000000-0000-4000-8000-000000000002";

const inversionista: Claims = {
  sub: "user-cliente-1",
  app_role: "client",
  aal: "aal2",
  client_id: SUSCRIPTOR,
};
const otroInversionista: Claims = {
  sub: "user-cliente-2",
  app_role: "client",
  aal: "aal2",
  client_id: OTRO_SUSCRIPTOR,
};
const tesoreria: Claims = { sub: "user-tesoreria", app_role: "operations", aal: "aal2" };

describe("S10 E2E · Pagaré: consulta, retención y liquidación fuera de plataforma", () => {
  it("calcula capital, intereses y retención sin exponer operaciones de pago", () => {
    expect(patrimonioSuficientePagare(600_000)).toBe(true);
    const resultado = calcularPagare({ principal: 10_000, tea: 0.115 });
    expect(resultado).toEqual({
      interesBruto: 1_150,
      retencionIr: 57.5,
      totalAPagar: 11_092.5,
    });
    expect(retencionPdt0617(resultado.interesBruto)).toBe(57.5);

    // calcularPagare es solo cálculo: no existe ninguna operación de pago.
    const operacionesDePago = Object.keys(moduloPagare).filter((nombre) =>
      /^(pagar|pay|transfer)/i.test(nombre),
    );
    expect(operacionesDePago).toEqual([]);

    expect(
      validarSolicitudEmision({
        tipo: "factura",
        cliente_id: SUSCRIPTOR,
        descripcion: "Intereses pagaré serie A-001",
        monto: 1_150,
        fecha: AHORA.toISOString(),
        aprobado: false,
      }),
    ).toMatchObject({ ok: false, error: "approval_required" });
    const emision = validarSolicitudEmision({
      tipo: "factura",
      cliente_id: SUSCRIPTOR,
      descripcion: "Intereses pagaré serie A-001",
      monto: resultado.interesBruto,
      fecha: AHORA.toISOString(),
      aprobado: true,
    });
    expect(emision.ok && datosComprobanteSunat(emision.value)).toMatchObject({
      regimen: "PDT 0617",
      aprobado: true,
    });
  });

  it("aísla los pagarés por suscriptor y bloquea el acceso cruzado", () => {
    const pagares = [
      { subscriber_id: SUSCRIPTOR, serie: "A-001", capital: 10_000 },
      { subscriber_id: OTRO_SUSCRIPTOR, serie: "B-001", capital: 50_000 },
    ];

    expect(filtrarPorRls(pagares, inversionista, { campo: "subscriber_id" })).toEqual([
      pagares[0],
    ]);
    expect(filtrarPorRls(pagares, otroInversionista, { campo: "subscriber_id" })).toEqual([
      pagares[1],
    ]);
    expect(filtrarPorRls(pagares, tesoreria, { campo: "subscriber_id" })).toEqual(pagares);
  });

  it("registra el aviso de vencimiento con correlation_id e idempotencia determinista", () => {
    const calculo = calcularPagare({ principal: 10_000, tea: 0.115 });
    const vencimiento = new Date(AHORA.getTime() + 15 * 86_400_000);
    const dias = Math.round((vencimiento.getTime() - AHORA.getTime()) / 86_400_000);
    expect(dias).toBe(15);

    const correlationId = correlationIdDesde(
      new Headers({ "x-correlation-id": "corr-e2e-pagare" }),
    );
    const evento: EventoIntegracion = crearEvento({
      type: "pagare.aviso_vencimiento",
      source: "orion:intranet",
      data: { serie: "A-001", retencion: calculo.retencionIr, dias },
      correlation_id: correlationId,
      event_id: "evt-aviso-a-001",
      ahora: AHORA,
    });

    expect(evento.correlation_id).toBe("corr-e2e-pagare");
    expect(claveIdempotencia(evento, "erp")).toBe(claveIdempotencia(evento, " ERP "));
    expect(claveIdempotencia(evento, "erp")).not.toBe(claveIdempotencia(evento, "sunat"));

    const solicitud = validarSolicitudErp({
      flujo: "pagare.operacion",
      entity_id: "A-001",
      datos: datosEventoErp({
        flujo: "pagare.operacion",
        entity_id: "A-001",
        datos: { correlation_id: evento.correlation_id },
      }),
    });
    expect(solicitud.ok).toBe(true);
    expect(validarSolicitudErp({ flujo: "flujo.invalido", entity_id: "A-001", datos: {} })).toMatchObject(
      { ok: false, error: "invalid_flow" },
    );
  });
});
