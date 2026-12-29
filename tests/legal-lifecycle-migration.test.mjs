import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migrationPath = new URL(
  "../supabase/migrations/20261228220000_add_legal_lifecycle_and_relations.sql",
  import.meta.url,
);
const sql = readFileSync(migrationPath, "utf8");

test("legal act relations preserve the type, source evidence and validation state", () => {
  assert.match(sql, /create table if not exists public\.legal_act_relations/i);
  for (const relation of [
    "amended_by", "repealed_by", "revokes", "rectifies", "regulates",
    "implements", "consolidates", "cites", "supersedes",
  ]) assert.ok(sql.includes(`'${relation}'`), `missing relation type ${relation}`);
  assert.match(sql, /source_id uuid not null references public\.legal_sources/i);
  assert.match(sql, /evidence_excerpt text not null/i);
  assert.match(sql, /validation_status.*pending.*validated.*rejected/is);
});

test("public relationship reads require validated evidence and public official sources", () => {
  assert.match(sql, /alter table public\.legal_act_relations enable row level security/i);
  assert.match(sql, /validation_status\s*=\s*'validated'/i);
  assert.match(sql, /s\.is_public\s*=\s*true/i);
  assert.match(sql, /s\.validation_status\s*=\s*'validated'/i);
  assert.match(sql, /r\.is_official\s*=\s*true/i);
  assert.match(sql, /r\.ingestion_enabled\s*=\s*true/i);
  assert.match(sql, /third_series_authorized/i);
});

test("legal status history is append-only for authenticated public users", () => {
  assert.match(sql, /create table if not exists public\.legal_act_status_history/i);
  assert.match(sql, /previous_status text/i);
  assert.match(sql, /new_status text not null/i);
  assert.match(sql, /reason text not null/i);
  assert.match(sql, /source_id uuid not null references public\.legal_sources/i);
  assert.match(sql, /for insert to service_role/i);
  assert.doesNotMatch(sql, /for update to anon, authenticated/i);
  assert.doesNotMatch(sql, /for delete to anon, authenticated/i);
});

test("the lifecycle timeline RPC only returns validated public relations", () => {
  assert.match(sql, /create or replace function public\.get_legal_act_timeline/i);
  assert.match(sql, /security invoker/i);
  assert.match(sql, /grant execute on function public\.get_legal_act_timeline\(uuid\) to anon, authenticated/i);
  assert.match(sql, /order by.*effective_on.*desc/is);
  assert.match(sql, /order by 10 desc nulls last, 7 desc, 6/i);
  assert.doesNotMatch(sql, /order by[^;]*related_act_year/i);
});

test("migration does not modify existing legal statuses or ingest legal documents", () => {
  assert.doesNotMatch(sql, /update public\.legal_acts\s+set\s+legal_status/is);
  assert.doesNotMatch(sql, /insert into public\.legal_acts/i);
  assert.doesNotMatch(sql, /insert into public\.legal_versions/i);
  assert.doesNotMatch(sql, /insert into public\.legal_provisions/i);
  assert.doesNotMatch(sql, /update public\.legal_source_registry/i);
});
