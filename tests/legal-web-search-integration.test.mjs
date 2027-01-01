import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const edge = readFileSync(
  new URL("../supabase/functions/decreto-legal-engine/index.ts", import.meta.url),
  "utf8"
);

test("supplements the internal corpus with Groq live web research and keeps Gemini synthesis-only", () => {
  assert.match(edge, /buildLegalSearchQueries/);
  assert.match(edge, /groq_live_web_research/);
  assert.match(edge, /GEMINI_API_KEY/);
  assert.match(edge, /provider === "gemini"/);\n  assert.doesNotMatch(edge, /google_search|openrouter/i);
  assert.match(edge, /browser_search/);
});

test("keeps external web references explicitly unvalidated", () => {
  assert.match(edge, /validationStatus: "not_validated"/);
  assert.match(edge, /legalStatusConfirmed: false/);
  assert.match(edge, /sourceValidation: "not_validated"/);
  assert.match(edge, /excluded_from_ingestion/);
});

test("does not let synthesis-only fallbacks invent or discover legal sources", () => {
  assert.match(edge, /Groq, Z\.A\.I\., NVIDIA and Cloudflare are ordered synthesis fallbacks/);
  assert.match(edge, /internal_corpus_synthesis/);
  assert.match(edge, /Responde exclusivamente com base nos excertos documentais fornecidos/);
  assert.match(edge, /if \(references\.length && configuredProviders\.some/);
});

test("keeps internal corpus search under the authenticated user context", () => {
  assert.match(edge, /context\.supabase\.rpc\(\s*"search_legal_provisions"/);
  assert.match(edge, /context\.supabaseAdmin\.rpc\(\s*"consume_legal_query_quota"/);
});

test("bounds external provider requests so one provider cannot hang the legal engine", () => {
  assert.match(edge, /PROVIDER_FETCH_TIMEOUT_MS = 6_000/);
  assert.match(edge, /Promise\.all\(searchQueries\.map/);
  assert.match(edge, /synthesisBudgetMs = 9_000/);
  assert.match(edge, /references\.length === 0 && configuredProviders\.includes\("groq"\)/);
  assert.match(edge, /fetchWithTimeout/);
  assert.equal((edge.match(/await fetch\(/g) || []).length, 1);
});
