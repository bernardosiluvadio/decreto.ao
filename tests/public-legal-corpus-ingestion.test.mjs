import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migrationDir = new URL("../supabase/migrations/", import.meta.url);
const files = {
  lei5: "20261228134452_ingest_lei_5_20.sql",
  lei11: "20261228134455_ingest_lei_11_24.sql",
  lei8: "20261228134457_ingest_lei_8_22.sql",
  lei10: "20261228134500_ingest_lei_10_21_and_republication_10_18.sql",
  lei14First: "20261228134503_stage_lei_14_21_articles_001_222.sql",
  lei14Second: "20261228134507_complete_lei_14_21_articles_223_444.sql",
  lei5Search: "20261228134509_index_lei_5_20_identifiers.sql",
};

function migration(name) {
  return readFileSync(new URL(files[name], migrationDir), "utf8");
}

function provisionPayloads(sql) {
  const matches = [...sql.matchAll(/jsonb_to_recordset\(\$json\$([\s\S]*?)\$json\$::jsonb\)/g)];
  return matches.map((match) => JSON.parse(match[1]));
}

test("Lei n.º 5/20 keeps its 92 original articles and its Annex I separately indexed", () => {
  const sql = migration("lei5");
  const payloads = provisionPayloads(sql);
  assert.equal(payloads.length, 1);
  assert.equal(payloads[0].length, 93);
  assert.equal(payloads[0].filter((row) => row.provision_type === "article").length, 92);
  assert.ok(payloads[0].some((row) => row.provision_number === "Anexo I"));
  assert.match(sql, /DR-I-2020-10-LEI-5-20/);
  assert.match(sql, /not_consolidated/);
});

test("Lei n.º 11/24 records its 18 amended sections and all 18 additions", () => {
  const sql = migration("lei11");
  const [payload] = provisionPayloads(sql);
  assert.equal(payload.length, 42);
  for (const article of ["10.º-A", "10.º-B", "12.º-A", "16.º-A", "45.º-A", "54.º-A", "56.º-A", "60.º-A", "82.º-A", "88.º-A", "88.º-B", "88.º-C", "88.º-D", "88.º-E", "88.º-F", "88.º-G", "88.º-H", "88.º-I"]) {
    assert.ok(payload.some((row) => row.provision_number.startsWith(article.replace("º-", ".º-")) || row.heading.includes(article)), `Missing aditamento ${article}`);
  }
  assert.match(sql, /redacção dada pela Lei n.º 11\/24/);
  assert.match(sql, /not_consolidated/);
});

test("Lei n.º 8/22 indexes the enabling law and its 48-article Fiscal Benefits Code", () => {
  const [payload] = provisionPayloads(migration("lei8"));
  assert.equal(payload.length, 57);
  assert.equal(payload.filter((row) => row.metadata.scope === "enabling_law").length, 9);
  assert.equal(payload.filter((row) => row.metadata.scope === "tax_benefits_code").length, 48);
  assert.ok(payload.some((row) => row.heading.includes("Artigo 48.º")));
});

test("Lei n.º 10/21 and the 2021 republication of Lei n.º 10/18 are distinct payloads", () => {
  const payloads = provisionPayloads(migration("lei10"));
  assert.equal(payloads.length, 2);
  assert.equal(payloads[0].length, 22);
  assert.equal(payloads[1].length, 50);
  assert.ok(payloads[1].some((row) => row.heading.includes("Artigo 36º-A") || row.provision_number === "36-A"));
  assert.match(migration("lei10"), /republication_2021/);
  assert.match(migration("lei10"), /Lei n.º 10\/18, de 26 de Junho/);
});

test("Lei n.º 14/21 stages 444 articles and exposes the version only after the second batch", () => {
  const first = migration("lei14First");
  const second = migration("lei14Second");
  const [firstPayload] = provisionPayloads(first);
  const [secondPayload] = provisionPayloads(second);
  assert.equal(firstPayload.length, 222);
  assert.equal(secondPayload.length, 222);
  assert.equal(firstPayload[0].provision_number, "1");
  assert.equal(secondPayload.at(-1).provision_number, "444");
  assert.doesNotMatch(first, /set full_text=.*is_verified=true,is_public=true/s);
  assert.match(second, /article_count/);
  assert.match(second, /full_text=concat_ws[\s\S]*legal_provisions/);
});

test("the Lei 5/20 search identifier migration changes only its search heading metadata", () => {
  const sql = migration("lei5Search");
  assert.match(sql, /Lei n\.º 5\/20 — /);
  assert.match(sql, /search_title/);
  assert.doesNotMatch(sql, /legal_status\s*=\s*'in_force'/i);
  assert.doesNotMatch(sql, /is_consolidated\s*=\s*true/i);
});

test("legal status is not asserted as current validity by the ingestion migrations", () => {
  for (const name of ["lei5", "lei11", "lei8", "lei10", "lei14First", "lei14Second"]) {
    assert.doesNotMatch(migration(name), /legal_status\s*=\s*'in_force'/i, `${files[name]} must not certify current legal force`);
  }
});
