import test from "node:test";
import assert from "node:assert/strict";
import {
  getConfiguredAiProviders,
  getSynthesisProviderOrder,
  getNvidiaModel,
  extractOpenAiCompatibleResponse
} from "../supabase/functions/_shared/ai-provider-router.mjs";
import { buildLegalResearchPrompt } from "../supabase/functions/_shared/legal-research-prompt.mjs";

test("prioritises Groq, Gemini, Z.AI, NVIDIA and Cloudflare", () => {
  assert.deepEqual(getConfiguredAiProviders({
    NVIDIA_API_KEY: "nvidia",
    ZAI_API_KEY: "zai",
    GROQ_API_KEY: "groq",
    GEMINI_API_KEY: "gemini",
    CLOUDFLARE_ACCOUNT_ID: "account",
    CLOUDFLARE_API_TOKEN: "token"
  }), ["groq", "gemini", "zai", "nvidia", "cloudflare"]);
});

test("ignores OpenRouter credentials while recognising Gemini", () => {
  assert.deepEqual(getConfiguredAiProviders({
    GEMINI_API_KEY: "gemini",
    OPENROUTER_API_KEY: "must-not-be-used"
  }), ["gemini"]);
});

test("does not configure Cloudflare unless both credentials exist", () => {
  assert.deepEqual(getConfiguredAiProviders({
    CLOUDFLARE_ACCOUNT_ID: "account"
  }), []);
});

test("keeps only providers with configured credentials, in priority order", () => {
  assert.deepEqual(getConfiguredAiProviders({
    GROQ_API_KEY: "groq",
    NVIDIA_API_KEY: "nvidia",
    CLOUDFLARE_ACCOUNT_ID: "account",
    CLOUDFLARE_API_TOKEN: "token"
  }), ["groq", "nvidia", "cloudflare"]);
});

test("uses only supported providers in synthesis fallback order", () => {
  assert.deepEqual(getSynthesisProviderOrder(["cloudflare", "groq", "zai", "nvidia", "gemini", "openai"]), ["groq", "gemini", "zai", "nvidia", "cloudflare"]);
});

test("uses the configured NVIDIA hosted model by default", () => {
  assert.equal(getNvidiaModel({}), "nvidia/nemotron-3.5-lightning-30b-a3b");
});

test("allows an explicit NVIDIA model override", () => {
  assert.equal(getNvidiaModel({ NVIDIA_MODEL: "custom/model-id" }), "custom/model-id");
});

test("extracts HTTPS citations from OpenAI-compatible responses", () => {
  const result = extractOpenAiCompatibleResponse({
    choices: [{ message: {
      content: "Resposta jurídica.",
      annotations: [{ url_citation: { title: "Diário da República", url: "https://diario.example.ao/lei" } }]
    }}]
  });
  assert.equal(result.answer, "Resposta jurídica.");
  assert.deepEqual(result.citations, [{
    title: "Diário da República",
    url: "https://diario.example.ao/lei"
  }]);
});

test("deduplicates citations and rejects non-HTTPS URLs", () => {
  const result = extractOpenAiCompatibleResponse({
    choices: [{ message: {
      content: "Resposta",
      citations: [
        { title: "Fonte", url: "https://fonte.example.ao/a" },
        { title: "Insegura", url: "http://example.ao/a" }
      ],
      annotations: [{ url_citation: { title: "Fonte", url: "https://fonte.example.ao/a" } }]
    }}]
  });
  assert.equal(result.citations.length, 1);
});

test("keeps substantive anti-hallucination legal answer rules", () => {
  const prompt = buildLegalResearchPrompt("groq");
  assert.match(prompt, /explica com precisão o que a norma determina/);
  assert.ok(prompt.includes("Nunca uses a expressão 'conteúdo (exemplo)'"));
  assert.match(prompt, /Não omitas informação relevante apenas para encurtar a resposta/);
  assert.match(prompt, /pontos não confirmados e limites da pesquisa/);
});

