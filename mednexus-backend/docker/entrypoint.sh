#!/bin/sh
# Shared entrypoint for the api / queue / scheduler / reverb containers.
set -e
cd /var/www/html

mkdir -p storage/app/private storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs

# One APP_KEY shared by every container through the storage volume (unless provided).
if [ -z "$APP_KEY" ]; then
  if [ ! -s storage/app/.app_key ]; then
    php artisan key:generate --show > storage/app/.app_key
  fi
  APP_KEY="$(cat storage/app/.app_key)"
  export APP_KEY
fi

# Wait for PostgreSQL.
if [ "$DB_CONNECTION" = "pgsql" ]; then
  until php -r "new PDO('pgsql:host=${DB_HOST};port=${DB_PORT:-5432};dbname=${DB_DATABASE}', '${DB_USERNAME}', '${DB_PASSWORD}');" >/dev/null 2>&1; do
    echo "Waiting for PostgreSQL at ${DB_HOST}…"; sleep 2
  done
fi

# Only the API container migrates / seeds.
if [ "$RUN_MIGRATIONS" = "true" ]; then
  php artisan migrate --force
  if [ "$SEED_DEMO_DATA" = "true" ]; then php artisan mednexus:seed-if-empty; fi
  php artisan slots:generate
fi

php artisan config:cache >/dev/null
exec "$@"
