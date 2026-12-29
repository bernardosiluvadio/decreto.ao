import test from "node:test";
import assert from "node:assert/strict";
import { buildLegalSearchQueries } from "./legal-query.mjs";

test("expands criminal-record questions into equivalent legal terms", () => {
  assert.deepEqual(buildLegalSearchQueries("Que normas regulam o registo criminal?"), [
    "registo criminal",
    "certificado registo criminal",
    "identificacao criminal",
    "cadastro criminal"
  ]);
});

test("expands labour-law questions without losing the original terms", () => {
  assert.deepEqual(buildLegalSearchQueries("relações laborais em Angola"), [
    "relacoes laborais",
    "contrato trabalho",
    "direito trabalho",
    "legislacao laboral"
  ]);
});

test("returns no variants for an empty query", () => {
  assert.deepEqual(buildLegalSearchQueries("   "), []);
});
