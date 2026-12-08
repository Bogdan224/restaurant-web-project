#!/bin/bash
set -e

SOURCE="/docker-entrypoint-initdb.d/dump.sql"
TEMP="/tmp/restaurant_dump.sql"

echo "Preparing database dump..."

python3 - "$SOURCE" "$TEMP" <<'PY'
from pathlib import Path
import sys

source = Path(sys.argv[1])
target = Path(sys.argv[2])

raw = source.read_bytes()

# Decode UTF-16 (with or without BOM) or UTF-8.
if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
    text = raw.decode("utf-16")
elif b"\x00" in raw[:1000]:
    text = raw.decode("utf-16-le")
else:
    text = raw.decode("utf-8")

# Write UTF-8 without BOM and with LF line endings.
target.write_text(text, encoding="utf-8", newline="")

print("Database dump prepared successfully.")
PY

echo "Restoring database $POSTGRES_DB..."

psql \
    --set ON_ERROR_STOP=0 \
    --username="$POSTGRES_USER" \
    --dbname="$POSTGRES_DB" \
    --file="$TEMP"

echo "Database restoration completed."