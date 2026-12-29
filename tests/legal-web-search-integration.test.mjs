import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const edge = readFileSync(
  new URL("../supabase/functions/decreto-legal-engine/index.ts", import.meta.url),
  "utf8"
);

test("supplements the internal corpus with Groq and Gemini live web research", () => {
  assert.match(edge, /buildLegalSearchQueries/);
  assert.match(edge, /groq_live_web_research/);
  assert.match(edge, /gemini_live_web_research/);
  assert.match(edge, /google_search/);
  assert.match(edge, /browser_search/);
});

test("keeps external web references explicitly unvalidated", () => {
  assert.match(edge, /validationStatus: "not_validated"/);
  assert.match(edge, /legalStatusConfirmed: false/);
  assert.match(edge, /sourceValidation: "not_validated"/);
  assert.match(edge, /excluded_from_ingestion/);
});

test("does not let synthesis-only fallbacks invent or discover legal sources", () => {
  assert.match(edge, /Cloudflare and OpenRouter are synthesis-only fallbacks/);
  assert.match(edge, /internal_corpus_synthesis/);
  assert.match(edge, /Responde exclusivamente com base nos excertos documentais fornecidos/);
  assert.match(edge, /if \(references\.length && configuredProviders\.some/);
});

test("keeps internal corpus search under the authenticated user context", () => {
  assert.match(edge, /context\.supabase\.rpc\(\s*"search_legal_provisions"/);
  assert.match(edge, /context\.supabaseAdmin\.rpc\(\s*"consume_legal_query_quota"/);
});
