#!/usr/bin/env bash
# Apply every migration to a disposable local PostgreSQL (with Supabase stubs) and run SQL tests.
# Usage: PGHOST=/tmp/pg PGPORT=5433 PGUSER=postgres scripts/db-test.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB=ovacare_test_$$
psql -q -v ON_ERROR_STOP=1 -d postgres -c "create database $DB" >/dev/null
trap 'psql -q -d postgres -c "drop database if exists $DB" >/dev/null' EXIT
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f tests/db/supabase-stub.sql >/dev/null
for f in supabase/migrations/*.sql; do
  sed -e 's/create extension if not exists pg_cron;/-- (stub) pg_cron/' -e 's/create extension if not exists pg_net with schema extensions;/-- (stub) pg_net/' "$f" \
    | psql -q -v ON_ERROR_STOP=1 -d "$DB" >/dev/null 2>/tmp/migration.err || { echo "FAILED: $f"; cat /tmp/migration.err; exit 1; }
done
echo "applied $(ls supabase/migrations/*.sql | wc -l) migrations"
for t in tests/db/*.test.sql; do psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$t" || { echo "FAILED: $t"; exit 1; }; done
