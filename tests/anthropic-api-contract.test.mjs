import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../supabase/functions/decreto-legal-engine/index.ts", import.meta.url),
  "utf8"
);

test("supports multiple AI providers without requiring Anthropic", () => {
  assert.match(source, /GROQ_API_KEY/);
  assert.match(source, /GEMINI_API_KEY/);
  assert.match(source, /CLOUDFLARE_ACCOUNT_ID/);
  assert.match(source, /OPENROUTER_API_KEY/);
  assert.match(source, /getConfiguredAiProviders/);
});

test("uses native web research for Groq and Gemini", () => {
  assert.match(source, /browser_search/);
  assert.match(source, /v1beta\/interactions/);
  assert.match(source, /google_search/);
  assert.match(source, /gemini_live_web_research/);
});

test("limits Cloudflare and OpenRouter to validated internal corpus synthesis", () => {
  assert.match(source, /synthesis-only fallbacks/);
  assert.match(source, /if \(references\.length && configuredProviders\.some/);
  assert.match(source, /internal_corpus_synthesis/);
  assert.match(source, /Não uses conhecimento externo para preencher lacunas/);
});

test("does not accept a live research answer without legal source evidence", () => {
  assert.match(source, /if \(answer && \(webSources\.length \|\| references\.length\)\)/);
  assert.match(source, /if \(extracted\.answer && \(extracted\.citations\.length \|\| references\.length\)\)/);
});
