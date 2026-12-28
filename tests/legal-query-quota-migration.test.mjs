import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("../supabase/migrations/20261228011303_service_role_quota_rpc.sql", import.meta.url),
  "utf8"
);

test("removes direct table access for anonymous and authenticated users", () => {
  assert.match(migration, /revoke all on table public\.legal_query_usage from anon, authenticated/i);
  assert.match(migration, /drop policy if exists "Users can insert own legal query quota"/i);
  assert.match(migration, /drop policy if exists "Users can update own legal query quota"/i);
});

test("exposes the quota RPC only to service_role with SECURITY INVOKER", () => {
  assert.match(migration, /security invoker/i);
  assert.match(migration, /set search_path = pg_catalog, public/i);
  assert.match(migration, /revoke all on function public\.consume_legal_query_quota\(uuid, integer\)\s+from public, anon, authenticated/i);
  assert.match(migration, /grant execute on function public\.consume_legal_query_quota\(uuid, integer\)\s+to service_role/i);
  assert.doesNotMatch(migration, /grant execute on function public\.consume_legal_query_quota\([^)]*\)\s+to authenticated/i);
});
