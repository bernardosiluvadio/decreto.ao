import test from "node:test";
import assert from "node:assert/strict";
import { buildLegalSearchQueries, normalizeLegalSearchQuery } from "./legal-query.mjs";

test("expands criminal-record questions into equivalent legal terms", () => {
  assert.deepEqual(buildLegalSearchQueries("Que normas regulam o registo criminal?"), [
    "registo criminal",
    "certificado registo criminal",
    "identificacao criminal",
    "antecedentes criminais",
    "cancelamento registo criminal"
  ]);
});

test("expands labour-law questions without losing the original terms", () => {
  assert.deepEqual(buildLegalSearchQueries("Quais os direitos dos trabalhadores?"), [
    "direitos trabalhadores",
    "contrato trabalho",
    "direito trabalho",
    "direito laboral",
    "despedimento trabalhador"
  ]);
});

test("expands juridico-labour questions to the current Lei Geral do Trabalho corpus", () => {
  assert.deepEqual(
    buildLegalSearchQueries("Que lei regula as relações jurídico-laborais?"),
    [
      "relacoes juridico-laborais",
      "geral trabalho",
      "contrato trabalho",
      "direito trabalho",
      "direito laboral"
    ]
  );
});

test("expands fiscal questions into tax-law vocabulary", () => {
  assert.deepEqual(buildLegalSearchQueries("Quais as regras sobre IVA e impostos?"), [
    "iva impostos",
    "codigo geral tributario",
    "imposto valor acrescentado",
    "imposto rendimento",
    "beneficios fiscais"
  ]);
});

test("expands civil-registration questions", () => {
  assert.deepEqual(buildLegalSearchQueries("Como funciona o registo de nascimento?"), [
    "registo nascimento",
    "assento nascimento",
    "declaracao nascimento"
  ]);
});

test("preserves act identifiers and removes Portuguese diacritics", () => {
  assert.equal(normalizeLegalSearchQuery("Lei n.º 12/23 — Relações Laborais"), "12/23 relacoes laborais");
});

test("returns no variants for empty and non-string queries", () => {
  assert.deepEqual(buildLegalSearchQueries("   "), []);
  assert.deepEqual(buildLegalSearchQueries(null), []);
});



test("expands child-protection and juvenile-justice queries into Portuguese legal terminology", () => {
  assert.deepEqual(buildLegalSearchQueries("lei de protecção de menores"), [
    "protecao menores",
    "protecao crianca",
    "direitos crianca",
    "julgado menores",
    "medidas tutelares"
  ]);
});

test("expands common child-protection synonyms without requiring an act number", () => {
  assert.deepEqual(buildLegalSearchQueries("Quais as normas sobre direitos da criança e tutelares?"), [
    "direitos crianca tutelares",
    "protecao crianca",
    "protecao menores",
    "julgado menores",
    "medidas tutelares"
  ]);
});
