-- Contenido público de ORIÓN basado en fuentes oficiales actualizadas.
-- Idempotente: se puede volver a ejecutar sin duplicar filas.
-- Fuentes detalladas en docs/Contenido_Fuentes.md

BEGIN;

-- 1) Páginas institucionales y legales -------------------------------------
INSERT INTO content.pages (slug, title, body, published_at)
VALUES
  ('inicio', 'ORIÓN · Gestión de Inversiones y Patrimonio', $contenido$
ORIÓN es una firma de gestión de inversiones y patrimonio con sede en Nuevo Chimbote, Perú. Trabajamos con disciplina, transparencia y visión de largo plazo, bajo criterios de riesgo verificables y reporte periódico a nuestros clientes.

Este sitio tiene fines informativos. No realiza captación pública ni pagos en línea. El acceso a carteras, estados y documentos se ofrece únicamente en la zona autenticada, con sesión verificada y segundo factor (aal2).

Fuentes: Ley N.° 29733, Ley de Protección de Datos Personales (Congreso de la República, 03/07/2011, https://www.gob.pe/institucion/congreso-de-la-republica/normas-legales/243470-29733/); Código de Protección y Defensa del Consumidor (Indecopi).
$contenido$, now()),
  ('institucional', 'Institucional', $contenido$
Gestión profesional de carteras, acompañamiento patrimonial y cumplimiento normativo para clientes individuales e institucionales. Nuestro objeto social es la administración de inversiones y patrimonio con criterios de riesgo verificables.

Nosotros: ORIÓN opera con procesos de cumplimiento KYC/PLAFT, aprobadores distintos y trazabilidad de operaciones. La información patrimonial se muestra solo al titular, protegida por políticas de seguridad a nivel de fila (RLS) en la base de datos.

Sede: Nuevo Chimbote, Perú. Atención a clientes y visitas por cita previa.

La información de esta sección es institucional y no constituye una oferta de inversión ni una recomendación personalizada.

Fuentes: Ley N.° 29733 (https://www.gob.pe/institucion/congreso-de-la-republica/normas-legales/243470-29733/); glosario económico del Banco Central de Reserva del Perú (https://www.bcrp.gob.pe/publicaciones/glosario.html).
$contenido$, now()),
  ('educacion', 'Educación financiera', $contenido$
Aprende antes de invertir. Publicamos material educativo sobre mercados, ahorro, tasas de interés y glosario financiero, revisado por Cumplimiento.

El contenido es de fines educativos y no constituye recomendación de inversión, captación de ahorro ni oferta de productos financieros. No se solicitan datos patrimoniales en el registro a seminarios.

TEA (tasa efectiva anual) y TCEA (tasa de costo efectivo anual) son conceptos clave para comparar créditos: la TCEA incluye además gastos y comisiones. Un fondo de emergencia separa liquidez para imprevistos antes de asumir riesgo de inversión.

Fuentes: Glosario de Términos Económicos del BCRP (https://www.bcrp.gob.pe/publicaciones/glosario.html); material educativo de Indecopi para consumidores (https://consumidor.gob.pe/); orientación tributaria de SUNAT (https://orientacion.sunat.gob.pe/).
$contenido$, now()),
  ('legal/aviso', 'Aviso legal', $contenido$
ORIÓN · Gestión de Inversiones y Patrimonio, Nuevo Chimbote, Perú.

Este sitio es de uso informativo. No realiza captación pública de ahorro, no ofrece productos financieros al público general y no procesa pagos en línea. El acceso a información patrimonial, estados de cuenta y documentos requiere autenticación institucional con segundo factor.

La información publicada se actualiza de forma periódica y su versión vigente se gestiona en la base de datos del sistema. Para consultas o incidencias, utiliza el canal de soporte de la zona autenticada o contacta a administración.

Fuentes: Ley N.° 29733, Ley de Protección de Datos Personales (https://www.gob.pe/institucion/congreso-de-la-republica/normas-legales/243470-29733/); Ley N.° 29571, Código de Protección y Defensa del Consumidor (Indecopi).
$contenido$, now()),
  ('legal/privacidad', 'Política de privacidad', $contenido$
ORIÓN trata los datos personales de clientes y usuarios conforme a la Ley N.° 29733, Ley de Protección de Datos Personales, y su reglamento.

Datos que se tratan: identidad y contacto, información de expedientes KYC/PLAFT, documentos cargados en el repositorio privado y registros de auditoría. El acceso está limitado por roles, políticas de seguridad a nivel de fila y segundo factor en operaciones críticas.

Finalidades: gestión de la relación contractual, cumplimiento de obligaciones legales y regulatorias, emisión de reportes y atención de incidencias. No se venden ni comparten datos con terceros para fines publicitarios.

Derechos ARCO: acceso, rectificación, cancelación y oposición. Las solicitudes se atienden por el canal de soporte de la zona autenticada, con verificación de identidad y en los plazos previstos por la Ley N.° 29733 y su reglamento.

Conservación: los registros KYC/PLAFT y la documentación patrimonial se conservan por el plazo legal aplicable; los eventos de auditoría quedan asociados a un identificador de correlación.

Fuente: Ley N.° 29733 (https://www.gob.pe/institucion/congreso-de-la-republica/normas-legales/243470-29733/).
$contenido$, now()),
  ('legal/reclamaciones', 'Libro de reclamaciones', $contenido$
ORIÓN pone a disposición de sus clientes el Libro de Reclamaciones, en su versión física o virtual, conforme al artículo 150.° de la Ley N.° 29571, Código de Protección y Defensa del Consumidor.

Puedes registrar una queja por la atención recibida o un reclamo sobre un servicio contratado. El proveedor debe atender las quejas y reclamos en un plazo máximo e improrrogable de 15 días hábiles, según la normativa vigente.

Para presentar tu reclamo, utiliza el canal de soporte de la zona autenticada o solicita la hoja de reclamación en atención al cliente. La información es confidencial y su tratamiento se rige por la política de privacidad.

Fuente: Indecopi, “Emprendedores ya pueden generar su Libro de Reclamaciones de manera sencilla y sin costo” (25/11/2025, https://consumidor.gob.pe/2025/11/25/tulibrodereclamaciones/) y Código de Protección y Defensa del Consumidor, Ley N.° 29571.
$contenido$, now())
ON CONFLICT (slug) DO UPDATE
SET title = EXCLUDED.title,
    body = EXCLUDED.body,
    published_at = COALESCE(pages.published_at, EXCLUDED.published_at),
    updated_at = now();

-- 2) Agenda de seminarios (fechas futuras, cupos declarados) --------------
INSERT INTO content.events (id, title, starts_at, capacity, published, created_at, updated_at)
VALUES
  ('c5a46e68-bab6-50cc-b0e0-08f85ccb1b70',
   'TEA, TCEA y comparación de créditos',
   '2026-12-15 23:00:00+00', 30, true, now(), now()),
  ('0f5b58c0-74c8-515c-a030-b5d749de0fc5',
   'Fondo de emergencia y ahorro programado',
   '2027-01-19 23:00:00+00', 30, true, now(), now()),
  ('ad6747ac-dd8f-5d1f-afdc-f15ac09d720b',
   'Protección de datos y Libro de Reclamaciones',
   '2027-02-16 23:00:00+00', 25, true, now(), now())
ON CONFLICT (id) DO UPDATE
SET title = EXCLUDED.title,
    starts_at = EXCLUDED.starts_at,
    capacity = EXCLUDED.capacity,
    published = EXCLUDED.published,
    updated_at = now();

-- 3) Recursos gráficos del sitio ------------------------------------------
INSERT INTO content.assets (path, alt, mime, published, created_at)
VALUES
  ('/images/hero-orion.jpg',
   'Edificios de oficinas que representan la gestión institucional de ORIÓN',
   'image/jpeg', true, now()),
  ('/images/educacion-orion.jpg',
   'Materiales de estudio y libros sobre la mesa',
   'image/jpeg', true, now()),
  ('/images/seminarios-orion.jpg',
   'Público asistiendo a una charla educativa',
   'image/jpeg', true, now())
ON CONFLICT (path) DO UPDATE
SET alt = EXCLUDED.alt,
    mime = EXCLUDED.mime,
    published = EXCLUDED.published;

COMMIT;

SELECT 'paginas=' || (SELECT count(*) FROM content.pages)
    || ' eventos=' || (SELECT count(*) FROM content.events)
    || ' assets=' || (SELECT count(*) FROM content.assets) AS resultado;
