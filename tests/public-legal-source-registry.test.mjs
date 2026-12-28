import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const migrationDirectory = new URL("../supabase/migrations/", import.meta.url);
const migrationName = readdirSync(migrationDirectory)
  .find((name) => name.endsWith("_public_legal_source_registry.sql"));

test("public legal source registry migration exists", () => {
  assert.ok(migrationName, "The public source registry migration must be checked in.");
});

const migration = migrationName
  ? readFileSync(new URL(migrationName, import.meta.url), "utf8")
  : "";

test("registers official public Angolan legal sources", () => {
  for (const slug of [
    "diariodarepublica-i-serie",
    "assembleia-laws",
    "assembleia-diario-republica",
    "tribunal-supremo-legislacao",
    "tribunal-supremo-jurisprudencia",
    "tribunal-constitucional-legislacao",
    "tribunal-constitucional-jurisprudencia",
    "inacom-legislacao",
    "arseg-legislacao",
    "maptss-legislacao-laboral"
  ]) {
    assert.ok(migration.includes(slug), `Missing official source registry entry: ${slug}`);
  }
});

test("keeps the National Press Third Series excluded until a verified contract is enabled", () => {
  assert.match(migration, /imprensa-nacional-iii-serie/);
  assert.match(migration, /excluded_by_owner/);
  assert.match(migration, /third_series_authorized\s*=\s*false/i);
  assert.match(migration, /contract_verified_at/);
  assert.match(migration, /publication_series\s*=\s*'III'/i);
});

test("does not treat the Second Series as generally open without verifying each access route", () => {
  assert.match(migration, /imprensa-nacional-ii-serie/);
  assert.match(migration, /access_to_verify/);
  assert.match(migration, /ingestion_enabled\s*=\s*false/i);
});

test("blocks ingestion from sources that are not public or contract-authorized", () => {
  assert.match(migration, /enforce_legal_source_access/);
  assert.match(migration, /ingestion_enabled/);
  assert.match(migration, /open_public/);
  assert.match(migration, /open_public_partial/);
});
