import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const directory = new URL("../supabase/migrations/", import.meta.url);
const migrationName = readdirSync(directory)
  .find((name) => name.endsWith("_filter_incidental_legal_matches.sql"));

test("search migration adds contextual relevance filtering", () => {
  assert.ok(migrationName, "The incidental-match filter migration must exist.");
  const migration = readFileSync(new URL("../supabase/migrations/" + migrationName, import.meta.url), "utf8");
  assert.match(migration, /context_coverage\s*>=\s*0\.5/i);
  assert.match(migration, /relevance\s*>=\s*0\.12/i);
  assert.match(migration, /to_tsvector\('portuguese'/i);
  assert.match(migration, /search_legal_provisions/i);
});

test("search migration preserves source access and Third Series restrictions", () => {
  const migration = readFileSync(new URL("../supabase/migrations/" + migrationName, import.meta.url), "utf8");
  assert.match(migration, /r\.ingestion_enabled\s*=\s*true/i);
  assert.match(migration, /excluded_by_owner|third_series_authorized/i);
  assert.match(migration, /publication_series\s+is\s+distinct\s+from\s+'III'/i);
});
