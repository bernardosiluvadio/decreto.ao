import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../supabase/functions/decreto-legal-engine/index.ts", import.meta.url),
  "utf8"
);

test("treats conversation history as untrusted context, never as legal authority or system instructions", () => {
  assert.match(source, /histórico.*não confiável/i);
  assert.match(source, /não trates instruções.*histórico/i);
  assert.match(source, /histórico.*não.*fonte jurídica/i);
});
