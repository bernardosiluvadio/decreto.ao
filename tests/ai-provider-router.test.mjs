import test from "node:test";
import assert from "node:assert/strict";
import {
  getConfiguredAiProviders,
  getSynthesisProviderOrder,
  getGroqResearchModels,
  getNvidiaModel,
  extractOpenAiCompatibleResponse
} from "../supabase/functions/_shared/ai-provider-router.mjs";

test("prioritises NVIDIA, Z.ai, Groq and Cloudflare", () => {
  assert.deepEqual(
    getConfiguredAiProviders({
      NVIDIA_API_KEY: "configured",
      ZAI_API_KEY: "configured",
      GROQ_API_KEY: "configured",
      CLOUDFLARE_ACCOUNT_ID: "account",
      CLOUDFLARE_API_TOKEN: "configured"
    }),
    ["nvidia", "zai", "groq", "cloudflare"]
  );
});

test("ignores removed Gemini and OpenRouter credentials", () => {
  assert.deepEqual(
    getConfiguredAiProviders({
      GEMINI_API_KEY: "removed",
      OPENROUTER_API_KEY: "removed"
    }),
    []
  );
});

test("does not configure Cloudflare unless both credentials exist", () => {
  assert.deepEqual(
    getConfiguredAiProviders({ CLOUDFLARE_ACCOUNT_ID: "account" }),
    []
  );
  assert.deepEqual(
    getConfiguredAiProviders({ CLOUDFLARE_API_TOKEN: "token" }),
    []
  );
});

test("keeps only configured providers in priority order", () => {
  assert.deepEqual(
    getConfiguredAiProviders({
      GROQ_API_KEY: "configured",
      ZAI_API_KEY: "configured"
    }),
    ["zai", "groq"]
  );
});

test("uses NVIDIA, Z.ai and Cloudflare in synthesis fallback order", () => {
  assert.deepEqual(
    getSynthesisProviderOrder(["groq", "cloudflare", "zai", "nvidia"]),
    ["nvidia", "zai", "cloudflare"]
  );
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

test("uses the configured NVIDIA hosted model by default", () => {
  assert.equal(getNvidiaModel({}), "nvidia/nemotron-3-super-120b-a12b");
});

test("allows an explicit NVIDIA model override", () => {
  assert.equal(
    getNvidiaModel({ NVIDIA_MODEL: "nvidia/custom-model" }),
    "nvidia/custom-model"
  );
});

test("extracts HTTPS citations from OpenAI-compatible responses", () => {
  const result = extractOpenAiCompatibleResponse({
    choices: [{
      message: {
        content: "Resposta fundamentada.",
        citations: [{ title: "Fonte oficial", url: "https://example.gov.ao/lei" }]
      }
    }]
  });
  assert.equal(result.answer, "Resposta fundamentada.");
  assert.deepEqual(result.citations, [{
    title: "Fonte oficial",
    url: "https://example.gov.ao/lei"
  }]);
});

test("deduplicates citations and rejects non-HTTPS URLs", () => {
  const result = extractOpenAiCompatibleResponse({
    choices: [{
      message: {
        content: "Resposta.",
        citations: [
          { title: "HTTP", url: "http://example.org" },
          { title: "DR", url: "https://diariodarepublica.gov.ao/a" },
          { title: "DR duplicado", url: "https://diariodarepublica.gov.ao/a" }
        ]
      }
    }]
  });
  assert.equal(result.citations.length, 1);
  assert.equal(result.citations[0].title, "DR");
});
