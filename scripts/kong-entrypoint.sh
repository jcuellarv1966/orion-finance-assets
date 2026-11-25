#!/bin/sh
# Sustituye la variable de CORS en la configuración declarativa y delega en Kong.
set -eu
SITE_URL_VALUE="${SITE_URL:-http://127.0.0.1:3000}"
sed -i.bak "s|\${SITE_URL:-http://127.0.0.1:3000}|${SITE_URL_VALUE}|g" /etc/kong/kong.yml || true
exec /usr/local/bin/kong docker-start
