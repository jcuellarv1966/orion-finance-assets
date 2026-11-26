# Procedimiento de incidentes · ORIÓN (BORRADOR)

> Estado: **borrador S11-06** · Pendiente de aprobación por el Oficial de Cumplimiento.

## Clasificación

| Nivel | Ejemplo | Respuesta |
|---|---|---|
| P1 | Exposición de credenciales, acceso cruzado entre clientes, pérdida de datos | 1 h · escalar a Cumplimiento y Infra |
| P2 | Fallo de integración ERP/SUNAT/CRM, errores RLS, alertas de reintentos agotados | 4 h · Backend + Infra |
| P3 | Incidencia funcional sin impacto en datos | 1 día hábil · Soporte |

## Pasos

1. **Detectar:** alertas de `/var/log/orion/alerts.log` (S11-01), reporte de usuario o monitorización.
2. **Contener:** rotar secreto, pausar worker/cron o bloquear rol afectado; no borrar evidencia.
3. **Registrar:** `audit.audit_log` con `correlation_id` y ticket en `app.support_tickets` si aplica.
4. **Investigar:** revisar RLS, grants y `SECURITY DEFINER` con `scripts/s10_security_review.sql`.
5. **Remediar y verificar:** `npm run verify`, `npm audit` y prueba de restauración aislada (S11-02).
6. **Cerrar:** informe con causa raíz, impacto, acciones y fecha; aprobación de Cumplimiento.

Todo incidente P1 debe notificarse a la ANAF por los canales que defina Cumplimiento.
