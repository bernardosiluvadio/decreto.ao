import test from "node:test";
import assert from "node:assert/strict";
import { normalizeLegalSearchQuery, buildLegalSearchQueries } from "../supabase/functions/_shared/legal-query.mjs";

test("removes Portuguese question scaffolding and preserves the legal subject", () => {
  assert.equal(
    normalizeLegalSearchQuery("Que normas regulam o registo criminal em Angola?"),
    "registo criminal"
  );
});

test("normalizes accents without changing legal subject terms", () => {
  assert.equal(
    normalizeLegalSearchQuery("Quais são as regras de identificação criminal?"),
    "identificacao criminal"
  );
});

test("preserves act identifiers and article numbers", () => {
  assert.equal(normalizeLegalSearchQuery("Qual é a Lei n.º 38/20?"), "38/20");
});

test("returns an empty query for non-string or noise-only input", () => {
  assert.equal(normalizeLegalSearchQuery(null), "");
  assert.equal(normalizeLegalSearchQuery("Que normas existem em Angola?"), "");
});

test("expands IRPS aliases to the Angolan law identifier and full legal title", () => {
  const queries = buildLegalSearchQueries("lei irps");
  assert.ok(queries.includes("irps"));
  assert.ok(queries.includes("12/26"));
  assert.ok(queries.some((query) => query.includes("imposto") && query.includes("singulares")));
});
