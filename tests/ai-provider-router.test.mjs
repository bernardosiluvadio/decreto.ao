import test from "node:test";
import assert from "node:assert/strict";
import {
  getConfiguredAiProviders,\n  getGroqResearchModels,
  extractGeminiInteraction,
  extractOpenAiCompatibleResponse
} from "../supabase/functions/_shared/ai-provider-router.mjs";

test("selects configured providers in deterministic priority order", () => {
  const providers = getConfiguredAiProviders({
    GEMINI_API_KEY: "configured",
    GROQ_API_KEY: "configured",
    CLOUDFLARE_ACCOUNT_ID: "account",
    CLOUDFLARE_API_TOKEN: "configured"
  });
  assert.deepEqual(providers, ["groq", "gemini", "cloudflare"]);
});

test("uses the safe default provider order and excludes unconfigured providers", () => {
  assert.deepEqual(
    getConfiguredAiProviders({ GROQ_API_KEY: "configured" }),
    ["groq"]
  );
});

test("extracts Gemini text and verified URL citation metadata from interaction steps", () => {
  const result = extractGeminiInteraction({
    steps: [{
      type: "model_output",
      content: [{
        type: "text",
        text: "A lei estabelece o regime aplicável.",
        annotations: [{
          type: "url_citation",
          title: "Diário da República",
          url: "https://diariodarepublica.gov.ao/documento"
        }]
      }]
    }]
  });
  assert.equal(result.answer, "A lei estabelece o regime aplicável.");
  assert.deepEqual(result.citations, [{
    title: "Diário da República",
    url: "https://diariodarepublica.gov.ao/documento"
  }]);
});

test("rejects non-HTTPS and duplicate Gemini citations", () => {
  const result = extractGeminiInteraction({
    steps: [{
      type: "model_output",
      content: [{
        type: "text",
        text: "Resposta.",
        annotations: [
          { title: "HTTP", url: "http://example.org" },
          { title: "DR", url: "https://diariodarepublica.gov.ao/a" },
          { title: "DR duplicado", url: "https://diariodarepublica.gov.ao/a" }
        ]
      }]
    }]
  });
  assert.equal(result.citations.length, 1);
});

test("extracts text and citations from OpenAI-compatible provider responses", () => {
  const result = extractOpenAiCompatibleResponse({
    choices: [{
      message: {
        content: "Resposta fundamentada.",
        citations: [{ title: "Fonte oficial", url: "https://example.gov.ao/lei" }]
      }
    }]
  });
  assert.equal(result.answer, "Resposta fundamentada.");
  assert.equal(result.citations.length, 1);
});

test("uses GPT-OSS 20B as the default Groq web research model", () => {
  assert.deepEqual(getGroqResearchModels({}), ["openai/gpt-oss-20b"]);
});

test("falls back to GPT-OSS 20B when a configured Groq model is rate limited", () => {
  assert.deepEqual(
    getGroqResearchModels({ GROQ_MODEL: "openai/gpt-oss-120b" }),
    ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]
  );
});

test("does not retry the same Groq model twice", () => {
  assert.deepEqual(
    getGroqResearchModels({ GROQ_MODEL: "openai/gpt-oss-20b" }),
    ["openai/gpt-oss-20b"]
  );
});
