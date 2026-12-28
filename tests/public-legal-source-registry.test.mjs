import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("../supabase/migrations/20261228013029_public_legal_source_registry.sql", import.meta.url),
  "utf8"
);
const expansion = readFileSync(
  new URL("../supabase/migrations/20261228014742_expand_public_legal_source_registry.sql", import.meta.url),
  "utf8"
);
const discovery = readFileSync(
  new URL("../supabase/migrations/20261228015800_add_public_official_source_discovery.sql", import.meta.url),
  "utf8"
);

test("registers official and institutional public Angolan legal sources", () => {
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
    "maptss-legislacao-laboral",
    "cmc-legislacao",
    "bna-legislacao",
    "sic-legislacao",
    "minjusdh-legislacao"
  ]) {
    assert.ok(migration.includes(slug) || expansion.includes(slug) || discovery.includes(slug), `Missing source registry entry: ${slug}`);
  }
});

test("keeps the National Press Third Series excluded until a verified contract and explicit authorization", () => {
  assert.match(migration, /imprensa-nacional-iii-serie/);
  assert.match(migration, /excluded_by_owner/);
  assert.match(migration, /third_series_authorized boolean not null default false/i);
  assert.match(migration, /contract_verified_at/);
  assert.match(migration, /new\.publication_series = 'III'/);
  assert.match(migration, /access_policy <> 'contract_active'/);
});

test("does not enable paid Second Series access without authorization", () => {
  assert.match(migration, /'imprensa-nacional-ii-serie'[\s\S]*?'access_to_verify',true,true,true,false/);
});

test("only enables CMC open public documents while BNA remains discovery-only pending verification", () => {
  assert.match(expansion, /'cmc-legislacao'[\s\S]*?'open_public',\s*true,true,true,true/);
  assert.match(expansion, /'bna-legislacao'[\s\S]*?'access_to_verify',\s*true,true,true,false/);
});

test("enforces official source access and blocks public reads outside approved registry policies", () => {
  assert.match(migration, /enforce_legal_source_access/);
  assert.match(migration, /r\.ingestion_enabled = true/);
  assert.match(migration, /r\.access_policy in \('open_public','open_public_partial','contract_active'\)/);
  assert.match(migration, /publication_series is distinct from 'III'/);
});

test("keeps SIC and Ministry of Justice portals in discovery-only mode until documents and rights are verified", () => {
  assert.match(discovery, /'sic-legislacao'[\\s\\S]*?'access_to_verify',[\\s\\S]*?true,true,true,false,false/);
  assert.match(discovery, /'minjusdh-legislacao'[\\s\\S]*?'access_to_verify',[\\s\\S]*?true,true,true,false,false/);
  assert.match(discovery, /linked_pdf_has_lexlink_notice/);
});
