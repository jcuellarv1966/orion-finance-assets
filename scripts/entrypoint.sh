#!/bin/sh
set -e

# ORIÓN · INT-02: despacha la cola de notificaciones cada 15 minutos.
# El valor de CRON_SECRET se escribe literal en el crontab porque los trabajos
# cron no heredan el entorno del contenedor. Solo se usa si el secreto existe.
if [ -n "$CRON_SECRET" ]; then
  mkdir -p /etc/crontabs
  {
    echo 'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
    printf '*/15 * * * * wget -q -O /dev/null --header="Authorization: Bearer %s" http://localhost:3000/api/integrations/dispatch >> /var/log/orion-dispatch.log 2>&1\n' "$CRON_SECRET"
    printf '50 7 * * * wget -q -O /dev/null --header="Authorization: Bearer %s" http://localhost:3000/api/intranet/sab/reconcile >> /var/log/orion-reconcile.log 2>&1\n' "$CRON_SECRET"
    printf '30 7 * * * wget -q -O /dev/null --header="Authorization: Bearer %s" http://localhost:3000/api/intranet/sab/sync >> /var/log/orion-sab.log 2>&1\n' "$CRON_SECRET"
  } > /etc/crontabs/root
  crond
  echo "[orion] worker de notificaciones cada 15 min y conciliación diaria a las 07:50"
else
  echo "[orion] CRON_SECRET ausente: el worker no se programa"
fi

exec npm start
