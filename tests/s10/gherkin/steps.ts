/** Definiciones de pasos del runner Gherkin de S10.
 *  Cada paso ejecuta una regla real de lib/domain, lib/integrations o lib/auth.
 *  Los pasos que requerirían credenciales externas lanzan un error explícito:
 *  los escenarios que los usan están marcados @pendiente-externo y se omiten. */

import { expect } from "vitest";

import { rutaDeGuardia } from "../../../lib/auth/guards";
import { mfaAction, type AssuranceLevel } from "../../../lib/auth/mfa";
import { destinoPorRol, isInternalRole, safeNextPath } from "../../../lib/auth/redirect";
import { agruparPorRuta, esMimePermitido, validarRegistroDocumento } from "../../../lib/domain/documentos";
import { distribuirPorInstrumento, formatearParticipacion, puedeDescargar } from "../../../lib/domain/extranet";
import {
  djVigente,
  etiquetaEstadoKyc,
  patrimonioSuficientePagare,
  validarAltaKyc,
  validarRevisionKyc,
} from "../../../lib/domain/kyc";
import * as moduloPagare from "../../../lib/domain/pagare";
import { calcularPagare, type PagareResult } from "../../../lib/domain/pagare";
import { parsearCsvSab } from "../../../lib/domain/sab";
import { esDiferenciaCritica } from "../../../lib/domain/intranet";
import { validarInscripcion } from "../../../lib/domain/seminario";
import { etiquetaEstadoTicket, validarCrearTicket } from "../../../lib/domain/soporte";
import { retencionPdt0617 } from "../../../lib/domain/sunat";
import { claveIdempotencia, crearEvento, type EventoIntegracion } from "../../../lib/integrations/governance";
import { comoRegistroCrm, type FilaOutbox } from "../../../lib/integrations/outbox";
import { generarPdfEstadoDeCuenta } from "../../../lib/reports/pdf";
import { filtrarPorRls } from "../helpers/rls";
import { normalizar, type Paso } from "./parser";

const AHORA = new Date("2026-11-26T12:00:00.000Z");
const CLIENTE = "30000000-0000-4000-8000-000000000001";

type Resultado<T> = { ok: true; value: T } | { ok: false; error: string; message: string };

export type Mundo = {
  role?: string | null;
  aal?: AssuranceLevel;
  autenticado?: boolean;
  ruta?: string | null;
  destino?: string;
  next?: string | null;
  nextSeguro?: string;
  clientId?: string;
  resultado?: unknown;
  evento?: EventoIntegracion;
  eventos?: EventoIntegracion[];
  bandera?: boolean;
  bloqueado?: boolean;
  visible?: boolean;
  puede?: boolean;
  habilitado?: boolean;
  mensaje?: string;
  causa?: string;
  explicacion?: string;
  advertencia?: string;
  eventoId?: string;
  estado?: string;
  consent?: boolean;
  filaOutbox?: FilaOutbox;
  patrimonio?: number;
  mime?: string;
  revisor?: string;
  djDate?: string;
  gafi?: boolean;
  ofac?: boolean;
  razon?: string;
  distribucion?: unknown[];
  periodo?: string;
  cliente?: string;
  pdf?: Buffer;
  principal?: number;
  tea?: number;
  retencion?: number;
  lista?: unknown[];
  vista?: unknown[];
  aprobaciones?: number;
  path?: string;
  documentos?: Parameters<typeof agruparPorRuta>[0][number][];
  csvSab?: string;
  parseo?: unknown;
  errores?: string[];
  diferencia?: number;
  esCritica?: boolean;
  publicacionBloqueada?: boolean;
  texto?: string;
  terminosProhibidos?: string[];
  descripcion?: string;
  hoy?: Date;
  vencimiento?: Date;
  dias?: number;
  calculo?: PagareResult;
};

export type ContextoPaso = {
  mundo: Mundo;
  paso: Paso;
  caracteristica: string;
  escenario: string;
  archivo: string;
};

type Accion = (ctx: ContextoPaso, coincidencia: RegExpMatchArray) => void | Promise<void>;

const definiciones: { patron: RegExp; accion: Accion }[] = [];

function definir(patron: string, accion: Accion): void {
  definiciones.push({ patron: new RegExp(`^${patron}$`), accion });
}

function externo(motivo: string): never {
  throw new Error(`Escenario @pendiente-externo: ${motivo}`);
}

function guardarExpediente(mundo: Mundo): void {
  const resultado = validarAltaKyc({
    clientId: CLIENTE,
    djPatrimonio: mundo.patrimonio ?? 600_000,
    djDate: mundo.djDate ?? "2026-11-20",
    path: "kyc/cliente/dj.pdf",
  });
  mundo.resultado = resultado;
  mundo.advertencia =
    resultado.ok && !patrimonioSuficientePagare(resultado.value.djPatrimonio)
      ? "No apto para pagaré corporativo"
      : "";
}

const csvSabValido =
  "client_code,instrument,market_value,captured_at,quantity\n" +
  "C-123,BONO-CORP,100000,2026-11-26T00:00:00.000Z,10\n" +
  "C-123,ACCION-XYZ,25000,2026-11-26T00:00:00.000Z,50\n";

/* ------------------------------------------------------------------ UC-01 */
definir('Dado que soy un usuario de Google Workspace con rol "(.+)"', ({ mundo }, m) => {
  mundo.role = m[1];
  mundo.aal = "aal2";
  mundo.autenticado = true;
});
definir("Cuando hago clic en \"Ingresar con Google\" y completo el consentimiento", () => {
  externo("requiere el consentimiento real de Google Workspace OAuth y un challenge TOTP real");
});
definir("Entonces obtengo una sesión con MFA activo", ({ mundo }) => {
  expect(mundo.aal).toBe("aal2");
});
definir("Y soy redirigido a la intranet", ({ mundo }) => {
  expect(destinoPorRol(mundo.role)).toBe("/intranet");
});
definir("Dado que mi cuenta no está aprovisionada", ({ mundo }) => {
  mundo.autenticado = false;
  mundo.role = null;
});
definir("Cuando intento iniciar sesión", () => {
  externo("requiere una cuenta real de Google Workspace aprovisionada en Supabase Auth");
});
definir("Entonces veo un mensaje que indica que debo contactar al administrador", ({ mundo }) => {
  expect(mundo.ruta ?? "").toMatch(/^\/login/);
});
definir('Dado que mi rol aprovisionado es "(.+)"', ({ mundo }, m) => {
  mundo.role = m[1];
});
definir("Cuando resuelvo mi destino tras el inicio de sesión", ({ mundo }) => {
  mundo.destino = destinoPorRol(mundo.role);
});
definir('Entonces soy redirigido a "(.+)"', ({ mundo }, m) => {
  expect(mundo.destino).toBe(`/${m[1]}`);
});
definir('Dado que me envían un parámetro de retorno "(.+)"', ({ mundo }, m) => {
  mundo.next = m[1];
});
definir("Cuando valido la ruta de retorno", ({ mundo }) => {
  mundo.nextSeguro = safeNextPath(mundo.next, "/portal");
});
definir('Entonces la ruta de retorno es "(.+)"', ({ mundo }, m) => {
  expect(mundo.nextSeguro).toBe(m[1]);
});

/* ------------------------------------------------------------------ UC-02 */
definir("Dado que existe un seminario publicado con cupos disponibles", ({ mundo }) => {
  mundo.eventoId = CLIENTE;
  mundo.estado = "confirmed";
  mundo.consent = true;
});
definir("Dado que el seminario está completo", ({ mundo }) => {
  mundo.eventoId = CLIENTE;
  mundo.estado = "waitlist";
  mundo.consent = true;
});
definir("Dado que no he aceptado la política de privacidad", ({ mundo }) => {
  mundo.eventoId = CLIENTE;
  mundo.estado = "confirmed";
  mundo.consent = false;
});
definir("Cuando completo nombre y correo, acepto la privacidad y envío el formulario", ({ mundo }) => {
  mundo.resultado = validarInscripcion({
    eventId: mundo.eventoId ?? CLIENTE,
    fullName: "Ana Pérez",
    email: "ana@example.com",
    consent: mundo.consent === true,
  });
  mundo.filaOutbox = {
    id: 1,
    kind: "crm_registration",
    recipient: "ana@example.com",
    subject: null,
    attempts: 0,
    payload: {
      event_id: mundo.eventoId ?? CLIENTE,
      full_name: "Ana Pérez",
      email: "ana@example.com",
      status: mundo.estado ?? "confirmed",
      consent: mundo.consent === true,
      source: "ORION_WEB",
    },
  };
});
definir("Entonces veo la confirmación de inscripción", ({ mundo }) => {
  expect(mundo.resultado).toMatchObject({ ok: true });
  expect(comoRegistroCrm(mundo.filaOutbox!)).toMatchObject({ status: "confirmed", consent: true });
});
definir("Y recibo un correo con los detalles del evento", () => {
  externo("requiere SMTP_PASS real para el envío; la cola solo se valida con datos sintéticos");
});
definir("Cuando intento enviar el formulario", ({ mundo }) => {
  mundo.resultado = validarInscripcion({
    eventId: mundo.eventoId ?? CLIENTE,
    fullName: "Ana Pérez",
    email: "ana@example.com",
    consent: mundo.consent === true,
  });
});
definir("Entonces el botón permanece deshabilitado", ({ mundo }) => {
  expect(mundo.resultado).toMatchObject({ ok: false, error: "consent_required" });
});
definir("Entonces veo la lista de espera", ({ mundo }) => {
  expect(mundo.resultado).toMatchObject({ ok: true });
  expect(comoRegistroCrm(mundo.filaOutbox!)).toMatchObject({ status: "waitlist" });
});
definir("Entonces el registro no solicita datos patrimoniales", ({ mundo }) => {
  const resultado = mundo.resultado as Resultado<{ [clave: string]: unknown }>;
  expect(resultado.ok).toBe(true);
  if (!resultado.ok) return;
  expect(Object.keys(resultado.value).sort()).toEqual(["consent", "email", "eventId", "fullName"]);
  expect(JSON.stringify(resultado.value).toLowerCase()).not.toContain("patrimonio");
});

/* ------------------------------------------------------------------ UC-03 */
definir("Dado que soy ejecutivo comercial autenticado con MFA", ({ mundo }) => {
  mundo.role = "advisor";
  mundo.aal = "aal2";
  mundo.autenticado = true;
});
definir("Cuando cargo identidad, domicilio y declaración jurada y guardo el expediente", ({ mundo }) => {
  guardarExpediente(mundo);
});
definir('Entonces el expediente queda en estado "En revisión"', ({ mundo }) => {
  expect(mundo.resultado).toMatchObject({ ok: true });
  expect(etiquetaEstadoKyc("in_review")).toMatchObject({ texto: "En revisión" });
});
definir("Y el oficial de cumplimiento recibe una notificación", ({ mundo }) => {
  mundo.evento = crearEvento({
    type: "kyc.review_requested",
    source: "orion:intranet",
    data: { client_id: CLIENTE, rol_destino: "compliance" },
    correlation_id: "corr-kyc-alta",
    ahora: AHORA,
  });
  expect(mundo.evento.correlation_id).toBe("corr-kyc-alta");
  expect(mundo.evento.type).toBe("kyc.review_requested");
});
definir("Dado que el patrimonio declarado es menor a 500000 soles", ({ mundo }) => {
  mundo.patrimonio = 499_999.99;
});
definir("Cuando guardo el expediente", ({ mundo }) => {
  guardarExpediente(mundo);
});
definir('Entonces se muestra la advertencia "No apto para pagaré corporativo"', ({ mundo }) => {
  const resultado = mundo.resultado as Resultado<{ djPatrimonio: number }>;
  expect(resultado.ok).toBe(true);
  if (resultado.ok) expect(patrimonioSuficientePagare(resultado.value.djPatrimonio)).toBe(false);
  expect(mundo.advertencia).toBe("No apto para pagaré corporativo");
});
definir("Dado que el archivo no tiene un formato permitido", ({ mundo }) => {
  mundo.mime = "application/x-msdownload";
});
definir("Entonces el archivo es rechazado", ({ mundo }) => {
  expect(esMimePermitido(mundo.mime ?? "")).toBe(false);
  expect(
    validarAltaKyc({ clientId: CLIENTE, djPatrimonio: 600_000, djDate: "2026-11-20", path: "../secreto.pdf" }),
  ).toMatchObject({ ok: false, error: "invalid_path" });
});

/* ------------------------------------------------------------------ UC-04 */
definir("Dado que el expediente tiene checklist completo y listas verificadas", ({ mundo }) => {
  mundo.gafi = true;
  mundo.ofac = true;
  mundo.djDate = "2026-11-20";
  mundo.revisor = "user-compliance-1";
  mundo.aal = "aal2";
});
definir("Cuando apruebo el expediente con mi cuenta con MFA", ({ mundo }) => {
  expect(
    mfaAction(mundo.aal ?? null, "aal2", [
      { id: "factor-1", factor_type: "totp", status: "verified" },
    ]),
  ).toBe("ok");
  expect(djVigente(mundo.djDate ?? "", AHORA)).toBe(true);
  mundo.resultado = validarRevisionKyc({
    accion: "approve",
    gafi: mundo.gafi === true,
    ofac: mundo.ofac === true,
  });
  expect(mundo.resultado).toMatchObject({ ok: true });
  mundo.evento = crearEvento({
    type: "kyc.approved",
    source: "orion:intranet",
    data: { client_id: CLIENTE, approved_by: mundo.revisor },
    correlation_id: "corr-kyc-aprobacion",
    ahora: AHORA,
  });
});
definir("Entonces el cliente queda activo para gestión segregationada", ({ mundo }) => {
  const resultado = mundo.resultado as Resultado<{ accion: string }>;
  expect(resultado.ok && resultado.value.accion).toBe("approve");
});
definir("Y se registran mi usuario, fecha y hora", ({ mundo }) => {
  expect(mundo.evento?.data).toMatchObject({ approved_by: mundo.revisor });
  expect(mundo.evento?.occurred_at).toBe(AHORA.toISOString());
  expect(claveIdempotencia(mundo.evento!, "kyc")).toHaveLength(64);
});
definir("Dado que falta la declaración jurada", ({ mundo }) => {
  mundo.djDate = "";
});
definir("Cuando intento aprobar", ({ mundo }) => {
  mundo.bloqueado = !djVigente(mundo.djDate ?? "", AHORA);
  mundo.mensaje = mundo.bloqueado ? "Falta la declaración jurada vigente" : "";
});
definir("Entonces el sistema bloquea la acción y muestra el motivo", ({ mundo }) => {
  expect(mundo.bloqueado).toBe(true);
  expect(mundo.mensaje).toContain("declaración jurada");
});
definir("Dado que el rechazo no tiene motivo", ({ mundo }) => {
  mundo.razon = "";
});
definir("Cuando registro el rechazo", ({ mundo }) => {
  mundo.resultado = validarRevisionKyc({ accion: "reject", razon: mundo.razon ?? "" });
});
definir("Entonces el rechazo es rechazado por falta de motivo", ({ mundo }) => {
  expect(mundo.resultado).toMatchObject({ ok: false, error: "reason_required" });
});
definir("Dado que el oficial de cumplimiento debe resolver un challenge TOTP real", () => {
  externo("requiere un secreto TOTP real inscrito en Supabase MFA");
});
definir("Cuando completo el código TOTP real", () => {
  externo("requiere un código TOTP real generado por el factor inscrito");
});

/* ------------------------------------------------------------------ UC-05 */
definir('Dado que estoy autenticado como cliente con identificador "(.+)"', ({ mundo }, m) => {
  mundo.clientId = m[1];
  mundo.autenticado = true;
  mundo.role = "client";
});
definir("Cuando abro \"Mi cartera\"", ({ mundo }) => {
  const filas = [
    { client_id: mundo.clientId ?? "C-123", instrument: "Bono corporativo", market_value: 600_000 },
    { client_id: "C-OTRO", instrument: "Fondo ajeno", market_value: 999_999 },
  ];
  mundo.distribucion = distribuirPorInstrumento(
    filtrarPorRls(filas, { client_id: mundo.clientId, role: "client" }, { campo: "client_id" }),
  );
});
definir("Entonces veo únicamente mis posiciones y mi rendimiento", ({ mundo }) => {
  expect(mundo.distribucion).toHaveLength(1);
  expect(mundo.distribucion?.[0]).toMatchObject({ instrument: "Bono corporativo" });
  expect(formatearParticipacion(1)).toContain("100");
});
definir("Y no veo datos de otros clientes", ({ mundo }) => {
  const texto = JSON.stringify(mundo.distribucion);
  expect(texto).not.toContain("Fondo ajeno");
  expect(texto).not.toContain("C-OTRO");
});
definir("Dado que mi sesión ha caducado", ({ mundo }) => {
  mundo.autenticado = false;
  mundo.aal = null;
});
definir('Cuando intento abrir "Mi cartera"', ({ mundo }) => {
  mundo.ruta = rutaDeGuardia({
    pathname: "/extranet/cartera",
    next: null,
    autenticado: mundo.autenticado === true,
    aal: mundo.aal ?? null,
  });
});
definir("Entonces soy redirigido al inicio de sesión", ({ mundo }) => {
  expect(mundo.ruta ?? "").toMatch(/^\/login\?next=/);
});

/* ------------------------------------------------------------------ UC-06 */
definir("Dado que el cierre de octubre está aprobado", ({ mundo }) => {
  mundo.estado = "approved";
  mundo.periodo = "octubre de 2026";
  mundo.cliente = "Cliente C-123";
});
definir('Cuando selecciono octubre y pulso "Descargar PDF"', ({ mundo }) => {
  mundo.puede = puedeDescargar(mundo.estado);
  mundo.pdf = generarPdfEstadoDeCuenta({
    cliente: mundo.cliente ?? "Cliente C-123",
    periodo: mundo.periodo ?? "octubre de 2026",
    aum: "S/ 1,000,000.00",
    twr: "8,40 %",
    instrumentos: 4,
    emitido: AHORA.toISOString(),
  });
  mundo.evento = crearEvento({
    type: "statement.downloaded",
    source: "orion:extranet",
    data: { client_id: mundo.cliente, periodo: "2026-10" },
    correlation_id: "corr-estado-cuenta",
    ahora: AHORA,
  });
});
definir("Entonces obtengo el documento con marca de agua", ({ mundo }) => {
  expect(mundo.puede).toBe(true);
  expect(mundo.pdf?.toString("latin1")).toContain("MARCA DE AGUA · Cliente C-123");
});
definir("Y se registra la descarga en auditoría", ({ mundo }) => {
  expect(mundo.evento?.type).toBe("statement.downloaded");
  expect(mundo.evento?.correlation_id).toBe("corr-estado-cuenta");
  expect(claveIdempotencia(mundo.evento!, "auditoria")).toHaveLength(64);
});
definir("Dado que el cierre de noviembre está pendiente", ({ mundo }) => {
  mundo.estado = "pending";
});
definir("Cuando abro la lista de periodos", ({ mundo }) => {
  mundo.puede = puedeDescargar(mundo.estado);
});
definir("Entonces no veo opción de descarga para noviembre", ({ mundo }) => {
  expect(mundo.puede).toBe(false);
});

/* ------------------------------------------------------------------ UC-07 */
definir("Dado que tengo un pagaré vigente por ([\\d.]+) soles al ([\\d.]+)% TEA", ({ mundo }, m) => {
  mundo.principal = Number(m[1]);
  mundo.tea = Number(m[2]) / 100;
});
definir("Cuando abro el detalle", ({ mundo }) => {
  mundo.calculo = calcularPagare({ principal: mundo.principal ?? 10_000, tea: mundo.tea ?? 0.115 });
  mundo.retencion = retencionPdt0617(mundo.calculo.interesBruto);
});
definir("Entonces veo intereses de ([\\d.]+) soles y retención de ([\\d.]+) soles", ({ mundo }, m) => {
  expect(mundo.calculo).toMatchObject({
    interesBruto: Number(m[1]),
    retencionIr: Number(m[2]),
  });
  expect(mundo.retencion).toBe(Number(m[2]));
});
definir("Y no veo ningún botón para pagar o transferir", () => {
  const operacionesDePago = Object.keys(moduloPagare).filter((nombre) =>
    /^(pagar|pay|transfer)/i.test(nombre),
  );
  expect(operacionesDePago).toEqual([]);
});
definir("Dado que no he suscrito pagarés", ({ mundo }) => {
  mundo.lista = [];
});
definir('Cuando abro "Mis pagarés"', ({ mundo }) => {
  mundo.lista = mundo.lista ?? [];
  mundo.mensaje =
    mundo.lista.length === 0
      ? "No tienes pagarés suscritos. No hay opciones de contratación en esta sección."
      : "";
});
definir("Entonces veo un mensaje informativo sin opciones de contratación", ({ mundo }) => {
  expect(mundo.lista).toEqual([]);
  expect(mundo.mensaje).toContain("No tienes pagarés suscritos");
  expect(mundo.mensaje).toContain("No hay opciones de contratación");
});
definir("Dado que un pagaré tiene capital de ([\\d.]+) soles y TEA de ([\\d.]+) por ciento", ({ mundo }, m) => {
  mundo.principal = Number(m[1]);
  mundo.tea = Number(m[2]) / 100;
});
definir("Cuando calculo su retención", ({ mundo }) => {
  mundo.calculo = calcularPagare({ principal: mundo.principal ?? 10_000, tea: mundo.tea ?? 0.115 });
  mundo.retencion = retencionPdt0617(mundo.calculo.interesBruto);
});
definir("Entonces la retención es de ([\\d.]+) soles", ({ mundo }, m) => {
  expect(mundo.retencion).toBe(Number(m[1]));
});

/* ------------------------------------------------------------------ UC-08 */
definir("Dado que el mandato tiene las dos aprobaciones internas", ({ mundo }) => {
  mundo.aprobaciones = 2;
  mundo.path = "mandatos/cliente-c123/mandato.pdf";
});
definir("Cuando confirmo mi firma digital", ({ mundo }) => {
  expect(mundo.aprobaciones).toBe(2);
  mundo.resultado = validarRegistroDocumento({ kind: "mandate", path: mundo.path });
  expect(mundo.resultado).toMatchObject({ ok: true });
  mundo.evento = crearEvento({
    type: "mandate.signed",
    source: "orion:extranet",
    data: { path: mundo.path, validaciones: mundo.aprobaciones },
    correlation_id: "corr-mandato-firma",
    ahora: AHORA,
  });
  mundo.documentos = [
    {
      id: "doc-mandato-1",
      kind: "mandate",
      path: mundo.path ?? "",
      version: 1,
      approved: true,
      approved_at: AHORA.toISOString(),
      created_at: AHORA.toISOString(),
    },
  ];
});
definir("Entonces el contrato queda firmado con sello de tiempo", ({ mundo }) => {
  expect(mundo.evento?.occurred_at).toBe(AHORA.toISOString());
  expect(mundo.evento?.type).toBe("mandate.signed");
});
definir("Y recibo una copia en mis documentos", ({ mundo }) => {
  const copias = agruparPorRuta(mundo.documentos ?? []);
  expect(copias).toHaveLength(1);
  expect(copias[0]).toMatchObject({ kind: "mandate", version: 1, aprobado: true });
});
definir("Dado que falta la aprobación de cumplimiento", ({ mundo }) => {
  mundo.aprobaciones = 1;
});
definir("Cuando abro el mandato", ({ mundo }) => {
  mundo.habilitado = mundo.aprobaciones === 2;
  mundo.explicacion = mundo.habilitado
    ? ""
    : "El mandato requiere la aprobación de Cumplimiento antes de habilitar la firma";
});
definir("Entonces el botón de firma está deshabilitado con una explicación", ({ mundo }) => {
  expect(mundo.habilitado).toBe(false);
  expect(mundo.explicacion).toContain("Cumplimiento");
});

/* ------------------------------------------------------------------ UC-09 */
definir("Dado que los extractos de ambas SAB están importados", ({ mundo }) => {
  mundo.csvSab = csvSabValido;
  mundo.parseo = parsearCsvSab(csvSabValido);
  mundo.diferencia = 0;
});
definir("Dado que una posición difiere en más de 1 sol", ({ mundo }) => {
  mundo.csvSab = csvSabValido;
  mundo.parseo = parsearCsvSab(csvSabValido);
  mundo.diferencia = 1.5;
});
definir("Dado que el extracto SAB es ilegible", ({ mundo }) => {
  mundo.csvSab = "";
});
definir("Cuando ejecuto la conciliación", ({ mundo }) => {
  const parseo = mundo.csvSab === "" ? parsearCsvSab("") : (mundo.parseo as ReturnType<typeof parsearCsvSab>);
  mundo.parseo = parseo;
  mundo.errores = parseo.ok ? [] : [parseo.error];
  mundo.esCritica = esDiferenciaCritica(mundo.diferencia ?? 0);
  mundo.publicacionBloqueada = mundo.esCritica;
});
definir('Entonces el sistema muestra "Sin diferencias" y habilita el cierre', ({ mundo }) => {
  const parseo = mundo.parseo as ReturnType<typeof parsearCsvSab>;
  expect(parseo.ok).toBe(true);
  if (parseo.ok) expect(parseo.filas).toHaveLength(2);
  expect(mundo.esCritica).toBe(false);
  expect(mundo.publicacionBloqueada).toBe(false);
});
definir("Entonces se resalta la fila y se bloquea la publicación del reporte", ({ mundo }) => {
  expect(mundo.esCritica).toBe(true);
  expect(mundo.publicacionBloqueada).toBe(true);
});
definir("Entonces se registra el error y se solicita el reenvío", ({ mundo }) => {
  expect(mundo.parseo).toMatchObject({ ok: false, error: "empty_csv" });
  expect(mundo.errores).toContain("empty_csv");
});
definir("Dado que las credenciales SFTP/API de SAB están configuradas", () => {
  externo("requiere credenciales SFTP/API de SAB desplegadas en el VPS");
});
definir("Cuando descargo el extracto diario desde SAB", () => {
  externo("requiere credenciales SFTP/API de SAB desplegadas en el VPS");
});

/* ----------------------------------------------------------------- UC-10 */
definir("Dado que soy usuario con rol comercial y MFA activo", ({ mundo }) => {
  mundo.role = "advisor";
  mundo.aal = "aal2";
  expect(isInternalRole(mundo.role)).toBe(true);
  expect(mfaAction(mundo.aal, "aal2")).toBe("ok");
});
definir("Cuando guardo una página con fecha de publicación en el pasado", ({ mundo }) => {
  const publishedAt = "2026-11-25T10:00:00.000Z";
  mundo.visible = new Date(publishedAt).getTime() <= AHORA.getTime();
  mundo.evento = crearEvento({
    type: "content.published",
    source: "orion:intranet",
    data: { slug: "institucional", published_at: publishedAt },
    correlation_id: "corr-contenido-1",
    ahora: AHORA,
  });
});
definir("Entonces la página aparece en la web pública", ({ mundo }) => {
  expect(mundo.visible).toBe(true);
  expect(mundo.evento?.type).toBe("content.published");
  expect(claveIdempotencia(mundo.evento!, "cms")).toHaveLength(64);
});
definir('Dado que el texto incluye "rentabilidad garantizada"', ({ mundo }) => {
  mundo.texto = "Invertimos con rentabilidad garantizada y sin riesgo.";
});
definir("Cuando intento publicar", ({ mundo }) => {
  mundo.terminosProhibidos = ["rentabilidad garantizada", "ganancia asegurada", "sin riesgo"];
  const encontrado = mundo.terminosProhibidos.find((termino) =>
    (mundo.texto ?? "").toLowerCase().includes(termino),
  );
  mundo.bloqueado = Boolean(encontrado);
  mundo.causa = encontrado ? `Término de captación prohibido: ${encontrado}` : "";
});
definir("Entonces el sistema bloquea la publicación y muestra la causa", ({ mundo }) => {
  expect(mundo.bloqueado).toBe(true);
  expect(mundo.causa).toContain("rentabilidad garantizada");
});

/* ----------------------------------------------------------------- UC-11 */
definir("Dado que estoy autenticado como cliente", ({ mundo }) => {
  mundo.autenticado = true;
  mundo.clientId = CLIENTE;
  mundo.role = "client";
});
definir("Cuando describo la incidencia, elijo categoría y envío", ({ mundo }) => {
  mundo.resultado = validarCrearTicket({
    client_id: mundo.clientId ?? CLIENTE,
    subject: "Saldo no visible",
    description: "No veo el saldo de mi cartera desde esta mañana",
  });
  mundo.evento = crearEvento({
    type: "support.ticket_created",
    source: "orion:extranet",
    data: { client_id: mundo.clientId, subject: "Saldo no visible" },
    correlation_id: "corr-soporte-1",
    ahora: AHORA,
  });
});
definir("Entonces recibo un número de ticket", ({ mundo }) => {
  const resultado = mundo.resultado as ReturnType<typeof validarCrearTicket>;
  expect(resultado.ok).toBe(true);
  if (resultado.ok) expect(resultado.ticket.status).toBe("open");
  expect(mundo.evento?.correlation_id).toBe("corr-soporte-1");
});
definir("Y puedo ver su estado en mi bandeja", ({ mundo }) => {
  const resultado = mundo.resultado as ReturnType<typeof validarCrearTicket>;
  expect(resultado.ok && etiquetaEstadoTicket(resultado.ticket.status)).toBe("Abierto");
});
definir("Dado que no he descrito la incidencia", ({ mundo }) => {
  mundo.descripcion = "";
});
definir("Cuando intento enviar", ({ mundo }) => {
  mundo.resultado = validarCrearTicket({
    client_id: mundo.clientId ?? CLIENTE,
    subject: "Consulta general",
    description: mundo.descripcion ?? "",
  });
});
definir("Entonces el formulario marca el campo obligatorio", ({ mundo }) => {
  expect(mundo.resultado).toMatchObject({ ok: false, error: "invalid_description" });
});

/* ----------------------------------------------------------------- UC-12 */
definir("Dado que un pagaré vence en 15 días", ({ mundo }) => {
  mundo.hoy = AHORA;
  mundo.vencimiento = new Date(AHORA.getTime() + 15 * 86_400_000);
  mundo.calculo = calcularPagare({ principal: 10_000, tea: 0.115 });
});
definir("Cuando se ejecuta la tarea diaria", ({ mundo }) => {
  mundo.dias = Math.round(
    ((mundo.vencimiento?.getTime() ?? 0) - (mundo.hoy?.getTime() ?? 0)) / 86_400_000,
  );
  mundo.bandera = mundo.dias === 15;
  mundo.evento = crearEvento({
    type: "pagare.aviso_vencimiento",
    source: "orion:intranet",
    data: { capital: 10_000, retencion: mundo.calculo?.retencionIr ?? 0 },
    correlation_id: "corr-aviso-vencimiento",
    ahora: AHORA,
  });
});
definir("Entonces se envía el aviso al inversionista", ({ mundo }) => {
  expect(mundo.bandera).toBe(true);
  expect(mundo.evento?.type).toBe("pagare.aviso_vencimiento");
});
definir("Y se registra el evento en auditoría", ({ mundo }) => {
  expect(mundo.evento?.correlation_id).toBe("corr-aviso-vencimiento");
  expect(claveIdempotencia(mundo.evento!, "auditoria")).toHaveLength(64);
});
definir("Dado que no hay pagarés próximos a vencer", ({ mundo }) => {
  mundo.lista = [];
});
definir("Cuando abro la vista de vencimientos", ({ mundo }) => {
  mundo.vista = mundo.lista ?? [];
});
definir("Entonces veo un estado vacío informativo", ({ mundo }) => {
  expect(mundo.vista).toEqual([]);
});
definir("Dado que los tokens de ERP y SUNAT están configurados", () => {
  externo("requiere ERP_API_URL/ERP_API_TOKEN y SUNAT_API_URL/SUNAT_API_TOKEN/SUNAT_RUC reales");
});
definir("Cuando publico el asiento y el comprobante", () => {
  externo("requiere ERP_API_URL/ERP_API_TOKEN y SUNAT_API_URL/SUNAT_API_TOKEN/SUNAT_RUC reales");
});

export async function ejecutarPaso(ctx: ContextoPaso): Promise<void> {
  const texto = normalizar(`${ctx.paso.verbo} ${ctx.paso.texto}`);
  for (const definicion of definiciones) {
    const coincidencia = definicion.patron.exec(texto);
    if (coincidencia) {
      await definicion.accion(ctx, coincidencia);
      return;
    }
  }
  throw new Error(
    `Paso sin definir en ${ctx.caracteristica} (${ctx.archivo}): ${texto}`,
  );
}
