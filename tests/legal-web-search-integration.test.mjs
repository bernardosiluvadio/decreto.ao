import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const edgePath = new URL("../supabase/functions/decreto-legal-engine/index.ts", import.meta.url);
const edge = readFileSync(edgePath, "utf8");

test("legal engine searches approved institutional domains when the internal corpus has no direct match", () => {
  assert.match(edge, /buildOfficialLegalWebSearchTool/);
  assert.match(edge, /extractOfficialLegalWebSources/);
  assert.match(edge, /searchMode:\s*"official_web_discovery"/);
  assert.match(edge, /sourceValidation:\s*"not_validated"/);
  assert.match(edge, /legalStatusConfirmed:\s*false/);
});

test("external discovery never treats web results as verified legal corpus records", () => {
  assert.match(edge, /Não afirmes que um diploma está em vigor sem prova documental actualizada/);
  assert.match(edge, /Nunca reconstruas o texto de um artigo a partir de um resumo/);
  assert.match(edge, /sourceValidation:\s*"not_validated"/);
  assert.match(edge, /legalStatusConfirmed:\s*false/);
});

test("official web search is used only as a fallback when the internal corpus has no direct match", () => {
  assert.match(edge, /if \(!sources\.length\)/);
  assert.match(edge, /tools:\s*\[buildOfficialLegalWebSearchTool\(\)\]/);
  assert.match(edge, /searchMode:\s*"official_web_discovery"/);
});

test("web search is attached to the no-match fallback, not the normal corpus synthesis request", () => {
  const fallbackStart = edge.indexOf("const webResponse = await fetch");
  const fallbackTool = edge.indexOf("tools: [buildOfficialLegalWebSearchTool()]");
  const normalSynthesis = edge.indexOf("let aiResponse: Response");
  assert.ok(fallbackStart >= 0 && fallbackTool > fallbackStart);
  assert.ok(normalSynthesis > fallbackTool);
  assert.doesNotMatch(edge.slice(normalSynthesis), /tools:\\s*\\[buildOfficialLegalWebSearchTool\\(\\)\\]/);
});
