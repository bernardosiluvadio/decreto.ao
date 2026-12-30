import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../supabase/functions/decreto-legal-engine/index.ts", import.meta.url),
  "utf8"
);

test("supports the active AI providers without Gemini or OpenRouter", () => {
  assert.match(source, /GROQ_API_KEY/);
  assert.match(source, /NVIDIA_API_KEY/);
  assert.match(source, /ZAI_API_KEY/);
  assert.match(source, /CLOUDFLARE_ACCOUNT_ID/);
  assert.match(source, /getConfiguredAiProviders/);
  assert.doesNotMatch(source, /GEMINI_API_KEY/);
  assert.doesNotMatch(source, /OPENROUTER_API_KEY/);
});

test("uses Groq browser search for live legal research", () => {
  assert.match(source, /browser_search/);
  assert.match(source, /groq_live_web_research/);
  assert.match(source, /getGroqResearchModels/);
});

test("prefers validated internal legal sources over unvalidated live-Web answers", () => {
  assert.match(source, /validated official corpus passages exist/);
  assert.match(source, /webSources\.length > 0 && references\.length === 0/);
  assert.match(source, /validated internal corpus takes priority over unvalidated live-Web answer/);
});

test("synthesizes answers only from retrieved internal corpus passages", () => {
  assert.match(source, /if \(references\.length && configuredProviders\.length/);
  assert.match(source, /internal_corpus_synthesis/);
  assert.match(source, /Responde exclusivamente com base nos excertos documentais fornecidos/);
});
