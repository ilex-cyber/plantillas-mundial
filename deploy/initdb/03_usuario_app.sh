#!/bin/sh
# Se ejecuta una sola vez, cuando el contenedor de PostgreSQL crea la base por primera vez
set -e
psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v clave_app="$CLAVE_APP" -f /sql/02_usuario_app.sql
