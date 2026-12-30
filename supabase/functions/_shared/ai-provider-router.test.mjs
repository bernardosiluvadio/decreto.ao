import test from "node:test";
import assert from "node:assert/strict";
import { getNvidiaModel } from "./ai-provider-router.mjs";
import { buildLegalResearchPrompt } from "./legal-research-prompt.mjs";

test("uses a currently catalogued NVIDIA hosted model by default", () => {
  assert.equal(getNvidiaModel({}), "nvidia/nemotron-3-super-120b-a12b");
});

test("allows an explicit NVIDIA model override", () => {
  assert.equal(getNvidiaModel({ NVIDIA_MODEL: "custom/model-id" }), "custom/model-id");
});

test("requires substantive article-by-article explanations and forbids example content presented as law", () => {
  const prompt = buildLegalResearchPrompt("groq");
  assert.match(prompt, /explica com precisão o que a norma determina/);
  assert.match(prompt, /Nunca uses a expressão 'conteúdo \(exemplo\)'/);
  assert.match(prompt, /Não omitas informação relevante apenas para encurtar a resposta/);
  assert.match(prompt, /pontos não confirmados e limites da pesquisa/);
});
