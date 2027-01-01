import test from "node:test";
import assert from "node:assert/strict";
import {
  getConfiguredAiProviders,
  getProviderTimeoutMs,
  getSynthesisProviderOrder,
  getNvidiaModel,
  buildProviderSourceContext,
  extractOpenAiCompatibleResponse
} from "./ai-provider-router.mjs";
import { buildLegalResearchPrompt } from "./legal-research-prompt.mjs";

test("prioritises Groq, Gemini, Z.AI and NVIDIA before the remaining configured providers", () => {
  assert.deepEqual(getConfiguredAiProviders({
    NVIDIA_API_KEY: "nvidia",
    ZAI_API_KEY: "zai",
    GROQ_API_KEY: "groq",
    GEMINI_API_KEY: "gemini",
    CLOUDFLARE_ACCOUNT_ID: "account",
    CLOUDFLARE_API_TOKEN: "token"
  }), ["groq", "gemini", "zai", "nvidia", "cloudflare"]);
});

test("ignores OpenRouter credentials", () => {
  assert.deepEqual(getConfiguredAiProviders({
    OPENROUTER_API_KEY: "must-not-be-used"
  }), []);
});

test("does not configure Cloudflare unless both credentials exist", () => {
  assert.deepEqual(getConfiguredAiProviders({
    CLOUDFLARE_ACCOUNT_ID: "account"
  }), []);
});

test("keeps only configured providers in Groq, Gemini, Z.AI, NVIDIA priority order", () => {
  assert.deepEqual(getConfiguredAiProviders({
    GROQ_API_KEY: "groq",
    NVIDIA_API_KEY: "nvidia",
    CLOUDFLARE_ACCOUNT_ID: "account",
    CLOUDFLARE_API_TOKEN: "token"
  }), ["groq", "gemini", "nvidia", "cloudflare"]);
});

test("uses Groq, Gemini, Z.AI, NVIDIA then remaining providers for synthesis fallback", () => {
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
    }}
  });
  assert.equal(result.citations.length, 1);
});

test("keeps substantive anti-hallucination legal answer rules", () => {
  const prompt = buildLegalResearchPrompt("groq");
  assert.match(prompt, /explica com precisão o que a norma determina/);
  assert.match(prompt, /Nunca uses a expressão 'conteúdo \\(exemplo\\)'/);
  assert.match(prompt, /Não omitas informação relevante apenas para encurtar a resposta/);
  assert.match(prompt, /pontos não confirmados e limites da pesquisa/);
});

test("uses the currently listed NVIDIA Nemotron 3.5 model by default", () => {
  assert.equal(getNvidiaModel({}), "nvidia/nemotron-3.5-lightning-30b-a3b");
});

test("compacts corpus references for provider requests without losing citation identity", () => {
  const longText = "A".repeat(4000);
  const compact = buildProviderSourceContext([
    { reference: "[7]", diploma: "Lei n.º 1/20", title: "Lei de exemplo", text: longText, url: "https://diario.gov.ao/lei" },
    { reference: "[8]", diploma: "Decreto n.º 2/20", text: "Texto B" }
  ], { maxSources: 1, maxTextChars: 500 });
  assert.equal(compact.length, 1);
  assert.equal(compact[0].reference, "[7]");
  assert.equal(compact[0].text.length, 500);
  assert.equal(compact[0].url, "https://diario.gov.ao/lei");
});

test("caps provider timeouts to the remaining global request budget", () => {
  assert.equal(getProviderTimeoutMs(1000, 12000, 6000, 2000), 6000);
  assert.equal(getProviderTimeoutMs(1000, 12000, 6000, 8000), 5000);
  assert.equal(getProviderTimeoutMs(1000, 12000, 6000, 13000), 0);
});
