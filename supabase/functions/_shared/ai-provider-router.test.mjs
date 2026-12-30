import test from "node:test";
import assert from "node:assert/strict";
import {
  getConfiguredAiProviders,
  getSynthesisProviderOrder,
  getNvidiaModel,
  buildProviderSourceContext,
  getOpenAiModel,
  extractResponsesApiResponse,
  extractOpenAiCompatibleResponse
} from "./ai-provider-router.mjs";
import { buildLegalResearchPrompt } from "./legal-research-prompt.mjs";

test("prioritises Gemini before NVIDIA, then Z.ai, Groq, OpenAI and Cloudflare", () => {
  assert.deepEqual(getConfiguredAiProviders({
    GEMINI_API_KEY: "gemini",
    NVIDIA_API_KEY: "nvidia",
    ZAI_API_KEY: "zai",
    GROQ_API_KEY: "groq",
    OPENAI_API_KEY: "openai",
    CLOUDFLARE_ACCOUNT_ID: "account",
    CLOUDFLARE_API_TOKEN: "token"
  }), ["gemini", "nvidia", "zai", "groq", "openai", "cloudflare"]);
});

test("recognises restored Gemini and ignores OpenRouter credentials", () => {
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
  }), ["nvidia", "groq", "cloudflare"]);
});

test("uses Gemini before NVIDIA in synthesis fallback order", () => {
  assert.deepEqual(getSynthesisProviderOrder(["cloudflare", "openai", "groq", "zai", "nvidia", "gemini"]), ["gemini", "nvidia", "zai", "groq", "openai", "cloudflare"]);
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
  assert.match(prompt, /Nunca uses a expressão 'conteúdo \(exemplo\)'/);
  assert.match(prompt, /Não omitas informação relevante apenas para encurtar a resposta/);
  assert.match(prompt, /pontos não confirmados e limites da pesquisa/);
});

test("detects OpenAI only when its server-side API key is configured", () => {
  assert.deepEqual(getConfiguredAiProviders({ OPENAI_API_KEY: "server-secret" }), ["openai"]);
});
test("places Gemini before NVIDIA and OpenAI after Groq in synthesis fallback order", () => {
  assert.deepEqual(getSynthesisProviderOrder(["openai", "cloudflare", "groq", "zai", "nvidia", "gemini"]), ["gemini", "nvidia", "zai", "groq", "openai", "cloudflare"]);
});
test("extracts Responses API output text without assuming the first output item is text", () => {
  assert.deepEqual(extractResponsesApiResponse({ output: [
    { type: "reasoning", summary: [] },
    { type: "message", role: "assistant", content: [{ type: "output_text", text: "Resposta da OpenAI." }] }
  ] }), { answer: "Resposta da OpenAI.", citations: [] });
});
test("extracts only HTTPS source annotations from Responses API output", () => {
  const result = extractResponsesApiResponse({ output: [
    { type: "message", role: "assistant", content: [{ type: "output_text", text: "Resposta", annotations: [
      { title: "Fonte oficial", url: "https://diario.gov.ao/lei" },
      { title: "Não segura", url: "http://example.org" }
    ] }] }
  ] });
  assert.equal(result.citations.length, 1);
  assert.equal(result.citations[0].url, "https://diario.gov.ao/lei");
});
test("uses an explicit OpenAI model override and a documented default", () => {
  assert.equal(getOpenAiModel({}), "gpt-6.3-astra");
  assert.equal(getOpenAiModel({ OPENAI_MODEL: "gpt-custom" }), "gpt-custom");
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
