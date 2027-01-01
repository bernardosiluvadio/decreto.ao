import test from "node:test";
import assert from "node:assert/strict";
import { getKnownAngolanLegalSource } from "../supabase/functions/_shared/angolan-official-legal-sources.mjs";

test("recognizes a short IRPS query as Angolan law", () => {
  const source = getKnownAngolanLegalSource("lei irps");
  assert.equal(source?.act_number, "12/26");
  assert.equal(source?.jurisdiction, "AO");
  assert.equal(source?.effective_from, "2027-01-01");
});

test("recognizes the official law identifier and full title", () => {
  assert.equal(getKnownAngolanLegalSource("Lei n.º 12/26")?.act_number, "12/26");
  assert.equal(getKnownAngolanLegalSource("Código do Imposto sobre os Rendimentos das Pessoas Singulares")?.act_number, "12/26");
});

test("preserves a requested article number without inventing its text", () => {
  const source = getKnownAngolanLegalSource("artigo 22 do IRPS");
  assert.equal(source?.requested_article, "22");
  assert.match(source?.text ?? "", /texto integral no Diário da República/i);
});

test("does not match unrelated jurisdictions or unrelated queries", () => {
  assert.equal(getKnownAngolanLegalSource("IRPS Moçambique"), null);
  assert.equal(getKnownAngolanLegalSource("lei do trabalho"), null);
});
