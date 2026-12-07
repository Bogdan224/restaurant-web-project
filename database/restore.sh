#!/bin/bash
set -e

echo "Restoring database $POSTGRES_DB..."

psql \
    --set ON_ERROR_STOP=1 \
    --username="$POSTGRES_USER" \
    --dbname="$POSTGRES_DB" \
    --file=/docker-entrypoint-initdb.d/dump

echo "Database restoration completed."
