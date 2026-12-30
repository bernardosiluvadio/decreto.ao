import test from "node:test";
import assert from "node:assert/strict";
import { buildLegalResearchPrompt } from "./legal-research-prompt.mjs";

test("legal research prompt forbids fabricated examples and unsupported table rows", () => {
  const prompt = buildLegalResearchPrompt();
  assert.match(prompt, /PROIBIÇÃO ABSOLUTA DE EXEMPLOS FICTÍCIOS/);
  assert.match(prompt, /só inclui um artigo numa secção intitulada 'artigos confirmados'/);
  assert.match(prompt, /CITAÇÕES TÉCNICAS: não reproduzas identificadores internos de ferramentas, marcadores de posição, offsets, referências de linha ou tokens de citação/);
  assert.match(prompt, /Não afirmes que uma lei foi publicada, entrou em vigor, revogou outra ou foi rectificada sem fonte primária/);
});
