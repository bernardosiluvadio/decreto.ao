import test from "node:test";
import assert from "node:assert/strict";
import { buildEvidenceOnlyAnswer } from "../supabase/functions/_shared/legal-evidence-fallback.mjs";

test("returns a cited evidence-only answer when synthesis providers are unavailable", () => {
  const answer = buildEvidenceOnlyAnswer([{
    reference: "[1]",
    diploma: "Lei n.º 12/2023",
    title: "Lei Geral do Trabalho",
    heading: "ARTIGO 7.º",
    provision: "article 7",
    legal_status: "unverified",
    official_source: "MAPTSS",
    url: "https://maptss.gov.ao/lei.pdf",
    text: "Constituem fontes de regulação do Direito do Trabalho: a Constituição, a lei, os regulamentos, as convenções colectivas e o contrato de trabalho."
  }]);

  assert.match(answer, /Lei n.º 12\/2023/);
  assert.match(answer, /ARTIGO 7.º/);
  assert.match(answer, /não verificados/);
  assert.match(answer, /\[1\]/);
  assert.match(answer, /https:\/\/maptss.gov.ao\/lei.pdf/);
  assert.match(answer, /## 1\. Resposta directa e enquadramento/);
});

test("does not invent an answer when no documentary passages were recovered", () => {
  assert.equal(buildEvidenceOnlyAnswer([]), "");
  assert.equal(buildEvidenceOnlyAnswer([{ title: "Sem texto", text: "  " }]), "");
});

test("does not expose unsafe non-HTTPS source links in the evidence answer", () => {
  const answer = buildEvidenceOnlyAnswer([{
    reference: "[1]",
    diploma: "Lei n.º 1/2020",
    title: "Diploma",
    heading: "ARTIGO 1.º",
    text: "Texto documental.",
    url: "http://example.invalid/source"
  }]);
  assert.doesNotMatch(answer, /http:\/\/example\.invalid/);
  assert.match(answer, /Fonte não indicada/);
});
