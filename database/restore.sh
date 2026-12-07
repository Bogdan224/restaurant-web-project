#!/bin/bash
set -e

SOURCE="/docker-entrypoint-initdb.d/dump"
TEMP="/tmp/restaurant_dump.sql"

echo "Decoding database dump..."

python3 - "$SOURCE" "$TEMP" <<'PY'
from pathlib import Path
import sys

source = Path(sys.argv[1])
target = Path(sys.argv[2])

raw = source.read_bytes()

# Decode the original UTF-16 file or an already converted UTF-8 file.
if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
    text = raw.decode("utf-16")
elif b"\x00" in raw[:1000]:
    text = raw.decode("utf-16-le")
else:
    text = raw.decode("utf-8")

# Restore Russian characters.
repaired = text.encode("cp866").decode("utf-8")

target.write_text(repaired, encoding="utf-8", newline="")

print("Database dump encoding repaired successfully.")
PY

echo "Restoring database $POSTGRES_DB..."

psql \
    --set ON_ERROR_STOP=1 \
    --username="$POSTGRES_USER" \
    --dbname="$POSTGRES_DB" \
    --file="$TEMP"

echo "Database restoration completed."
