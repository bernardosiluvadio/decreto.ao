import test from "node:test";
import assert from "node:assert/strict";
import { getNvidiaModel, extractOpenAiCompatibleResponse } from "./ai-provider-router.mjs";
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

test("extracts OpenRouter web-search URL annotations as citations", () => {
  const result = extractOpenAiCompatibleResponse({
    choices: [{ message: {
      content: "A lei aplicável está publicada [Diário da República](https://diario.example.ao/lei).",
      annotations: [{
        type: "url_citation",
        url_citation: {
          title: "Diário da República",
          url: "https://diario.example.ao/lei"
        }
      }]
    }}]
  });
  assert.equal(result.answer.startsWith("A lei aplicável"), true);
  assert.deepEqual(result.citations, [{
    title: "Diário da República",
    url: "https://diario.example.ao/lei"
  }]);
});

test("deduplicates citations from OpenRouter annotations and citation arrays", () => {
  const result = extractOpenAiCompatibleResponse({
    choices: [{ message: {
      content: "Resposta",
      citations: [{ title: "Fonte", url: "https://fonte.example.ao/a" }],
      annotations: [{ url_citation: { title: "Fonte", url: "https://fonte.example.ao/a" } }]
    }}]
  });
  assert.equal(result.citations.length, 1);
});
