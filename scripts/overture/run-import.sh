#!/usr/bin/env bash
# Woechentlicher Overture-Import fuer die Anrufliste (Cron, Mo 03:00 UTC).
#   1) fetch_nrw.py   – Release laden, NRW-Kacheln filtern, Manifest (Staging, temporaer)
#   2) sales-import-places.ts – Vertrag pruefen, atomar veroeffentlichen, Altbestand deaktivieren, Cleanup
# Staging wird IMMER geloescht (auch bei Fehler). Log enthaelt nur Zaehlungen.
set -euo pipefail
REPO="/home/ubuntu/pagefoundry-prod"
ENV_FILE="${SALES_IMPORT_ENV:-/var/www/pagefoundry/.env}"
LOG_DIR="$REPO/logs"
mkdir -p "$LOG_DIR"
exec 9>"$LOG_DIR/.sales-places-import.lock"
flock -n 9 || { echo "$(date -Is) laeuft bereits" >>"$LOG_DIR/sales-places-import.log"; exit 0; }

STAGING="$(mktemp -d /tmp/sales-places-XXXXXX)"
trap 'rm -rf "$STAGING"' EXIT
cd "$REPO"
{
  echo "$(date -Is) start"
  if [ ! -x scripts/overture/.venv/bin/overturemaps ]; then
    python3 -m venv scripts/overture/.venv
    scripts/overture/.venv/bin/pip -q install -r scripts/overture/requirements.txt
  fi
  scripts/overture/.venv/bin/python -I scripts/overture/fetch_nrw.py --out "$STAGING" --jobs 3 ${1:+--release "$1"} | tail -3
  npx tsx scripts/sales-import-places.ts --staging "$STAGING" --env-file "$ENV_FILE"
  echo "$(date -Is) ende"
} >>"$LOG_DIR/sales-places-import.log" 2>&1
