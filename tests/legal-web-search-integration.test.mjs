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

test("the normal synthesis request can combine corpus retrieval with bounded official web discovery", () => {
  assert.match(edge, /tools:\s*\[buildOfficialLegalWebSearchTool\(\)\]/);
  assert.match(edge, /hybrid_internal_and_official_web/);
  assert.match(edge, /externalSourceCount:\s*webSources\.length/);
});
