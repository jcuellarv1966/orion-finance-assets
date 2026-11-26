-- Imágenes libres para las tarjetas de la app. Idempotente.
-- Licencias y créditos: docs/evidencia/creditos_imagenes.md
BEGIN;

INSERT INTO content.assets (path, alt, mime, published, created_at)
VALUES
  ('/images/mercados-orion.jpg', 'Gráfico de precios con velas japonesas', 'image/jpeg', true, now()),
  ('/images/cartera-orion.jpg', 'Panel de análisis de cartera en una pantalla', 'image/jpeg', true, now()),
  ('/images/ahorro-orion.jpg', 'Plant pequeño creciendo sobre monedas', 'image/jpeg', true, now()),
  ('/images/documentos-orion.jpg', 'Documentos financieros y calculadora sobre una mesa', 'image/jpeg', true, now()),
  ('/images/glosario-orion.jpg', 'Persona tomando notas con una libreta', 'image/jpeg', true, now()),
  ('/images/institucional-orion.jpg', 'Oficina institucional luminosa y minimalista', 'image/jpeg', true, now()),
  ('/images/cumplimiento-orion.jpg', 'Equipo revisando documentos de cumplimiento', 'image/jpeg', true, now()),
  ('/images/soporte-orion.jpg', 'Equipo de trabajo apoyando a un cliente', 'image/jpeg', true, now())
ON CONFLICT (path) DO UPDATE
SET alt = EXCLUDED.alt,
    mime = EXCLUDED.mime,
    published = EXCLUDED.published;

COMMIT;
SELECT 'assets_total=' || (SELECT count(*) FROM content.assets) AS resultado;
