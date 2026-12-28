import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");

test("does not advertise unimplemented mobile, offline, payment or paid-subscription features", () => {
  assert.doesNotMatch(app, /10\.000 Kz\/mês|Disponível gratuitamente para iOS e Android|App Store|Google Play|permite descarregar.{0,80}offline|pagamento via operadoras|Multicaixa Express|Unitel Money|Africell Money/i);
});

test("does not claim complete national coverage, expert validation or thousands of users", () => {
  assert.doesNotMatch(app, /Todos os diplomas legais angolanos|toda a legislação angolana|actualizados por especialistas|Junte-se a milhares de profissionais|5\.000\+|10\.000\+/i);
});

test("does not publish placeholder contact details or dead footer links", () => {
  assert.doesNotMatch(app, /923 000 000|href="#"/);
  assert.equal((app.match(/Luanda, Angola/g) || []).length, 1);
  assert.doesNotMatch(app, />Preços</);
});

test("explains the current limited corpus and the need to verify legal status", () => {
  assert.match(app, /corpus jurídico actualmente disponível/i);
  assert.match(app, /cobertura.*parcial|corpus.*parcial/i);
  assert.match(app, /vigência.*verificação|vigência.*confirmar/i);
});

test("discloses AI processing and warns against entering confidential personal data", () => {
  assert.match(app, /Anthropic/i);
  assert.match(app, /não inclua dados pessoais|não introduza dados pessoais/i);
  assert.match(app, /histórico recente/i);
});
