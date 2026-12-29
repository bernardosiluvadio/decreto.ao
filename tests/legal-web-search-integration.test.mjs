import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const edgePath = new URL("../supabase/functions/decreto-legal-engine/index.ts", import.meta.url);
const edge = readFileSync(edgePath, "utf8");

test("legal engine supplements the internal corpus with live institutional search", () => {
  assert.match(edge, /buildOfficialLegalWebSearchTool/);
  assert.match(edge, /buildOfficialLegalWebFetchTool/);
  assert.match(edge, /extractOfficialLegalWebSources/);
  assert.match(edge, /if \(!sources\.length \|\| Deno\.env\.get\("ANTHROPIC_API_KEY"\)\)/);
  assert.match(edge, /localReferences = sourceContext\(sources\)/);
  assert.match(edge, /searchMode:\s*"official_web_discovery"/);
});

test("web discovery receives internal corpus matches and returns both result sets", () => {
  assert.match(edge, /Disposições já encontradas no corpus interno validado/);
  assert.match(edge, /sources:\s*mergedSources/);
  assert.match(edge, /const mergedSources = \[\.\.\.localReferences, \.\.\.webSources\]\.map/);
  assert.match(edge, /reference: "\[" \+ \(index \+ 1\) \+ "\]"/);
  assert.match(edge, /sourceCount:\s*mergedSources\.length/);
});

test("external discovery never treats web results as verified legal corpus records", () => {
  assert.match(edge, /Não afirmes que um diploma está em vigor sem prova documental actualizada/);
  assert.match(edge, /Nunca reconstruas o texto de um artigo a partir de um resumo/);
  assert.match(edge, /sourceValidation:\s*"not_validated"/);
  assert.match(edge, /legalStatusConfirmed:\s*false/);
});

test("when live discovery finds nothing, existing corpus results still reach normal synthesis", () => {
  const discovery = edge.indexOf("const webResponse = await fetch");
  const normalSynthesis = edge.indexOf("let aiResponse: Response");
  assert.ok(discovery >= 0 && normalSynthesis > discovery);
  assert.match(edge, /if \(!sources\.length && relatedReferences\.length\)/);
  assert.match(edge, /if \(!sources\.length\) return json/);
});

test("normal corpus synthesis also uses bounded web search and retries without it when disabled", () => {
  const normalRequest = edge.slice(edge.indexOf("const aiPayload ="));
  assert.match(normalRequest, /tools:\s*\[buildOfficialLegalWebSearchTool\(\), buildOfficialLegalWebFetchTool\(\)\]/);
  assert.match(normalRequest, /web_fetch\|fetch\.\*not enabled/);
  assert.match(normalRequest, /tools:\s*\[buildOfficialLegalWebSearchTool\(\)\]/);
  assert.match(normalRequest, /internalOnlyPayload/);
  assert.match(normalRequest, /delete internalOnlyPayload\.tools/);
  assert.match(normalRequest, /web_search\|not enabled\|tool/);
  assert.match(normalRequest, /sources:\s*\[\.\.\.references, \.\.\.webSources\]/);
  assert.match(normalRequest, /hybrid_internal_and_official_web/);
});
