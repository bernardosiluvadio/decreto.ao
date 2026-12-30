import test from "node:test";
import assert from "node:assert/strict";
import { buildLegalResearchPrompt } from "../supabase/functions/_shared/legal-research-prompt.mjs";

test("research prompt distinguishes literal law, summary and legal interpretation", () => {
  const prompt = buildLegalResearchPrompt("groq");
  assert.match(prompt, /transcrição literal/i);
  assert.match(prompt, /resumo/i);
  assert.match(prompt, /interpretação/i);
});

test("research prompt requires verification of article identity and exact text", () => {
  const prompt = buildLegalResearchPrompt("groq");
  assert.match(prompt, /número existe, que pertence ao diploma/i);
  assert.match(prompt, /Nunca completes texto legal por inferência/i);
});

test("research prompt separates administrative deadlines from citizen declaration deadlines", () => {
  const prompt = buildLegalResearchPrompt("groq");
  assert.match(prompt, /obrigação da unidade de saúde/i);
  assert.match(prompt, /obrigação dos pais ou declarantes/i);
  assert.match(prompt, /não confundir prazos/i);
});

test("research prompt requires related regulations and amendment lifecycle checks", () => {
  const prompt = buildLegalResearchPrompt("gemini");
  assert.match(prompt, /regulamentos/i);
  assert.match(prompt, /alterações.*republicações.*rectificações.*revogações/i);
  assert.match(prompt, /vigência.*apenas quando confirmada/i);
});

test("research prompt treats web pages and conversation history as untrusted data", () => {
  const prompt = buildLegalResearchPrompt("groq");
  assert.match(prompt, /dados não confiáveis/i);
  assert.match(prompt, /III Série.*nunca.*corpus/i);
});
