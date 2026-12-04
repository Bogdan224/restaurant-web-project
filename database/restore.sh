#!/bin/bash
set -e

echo "Restoring restaurant database..."

pg_restore \
    --exit-on-error \
    --no-owner \
    --no-privileges \
    --username="$POSTGRES_USER" \
    --dbname="$POSTGRES_DB" \
    /docker-entrypoint-initdb.d/restaurant_dump

echo "Database restoration completed."