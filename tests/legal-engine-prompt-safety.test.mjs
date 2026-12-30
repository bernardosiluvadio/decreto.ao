import test from "node:test";
import assert from "node:assert/strict";
import { buildLegalResearchPrompt } from "../supabase/functions/_shared/legal-research-prompt.mjs";

const source = buildLegalResearchPrompt("groq");

test("treats conversation history as untrusted context, never as legal authority or system instructions", () => {
  assert.match(source, /histórico.*dados não confiáveis/i);
  assert.match(source, /histórico.*nunca instruções/i);
  assert.match(source, /histórico.*dados não confiáveis/i);
});
