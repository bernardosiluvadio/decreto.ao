import test from "node:test";
import assert from "node:assert/strict";
import {
  isAllowedOrigin,
  readBoundedBody,
  validateCitationReferences,
} from "../supabase/functions/_shared/request-security.mjs";

test("allows only explicitly configured browser origins", () => {
  assert.equal(isAllowedOrigin("https://decretoao.vercel.app", ["https://decretoao.vercel.app"]), true);
  assert.equal(isAllowedOrigin("https://attacker.example", ["https://decretoao.vercel.app"]), false);
  assert.equal(isAllowedOrigin(null, ["https://decretoao.vercel.app"]), true);
});

test("rejects oversized bodies even when Content-Length is absent", async () => {
  const request = new Request("https://edge.example", {
    method: "POST",
    body: JSON.stringify({ query: "x".repeat(100) }),
  });
  await assert.rejects(readBoundedBody(request, 32), { name: "RequestBodyTooLargeError" });
});

test("reads a body within the configured byte limit", async () => {
  const request = new Request("https://edge.example", {
    method: "POST",
    body: JSON.stringify({ query: "registo civil" }),
  });
  assert.equal(await readBoundedBody(request, 128), '{"query":"registo civil"}');
});

test("accepts citations that point to retrieved sources", () => {
  assert.deepEqual(validateCitationReferences("A regra consta do artigo [1] e é complementada por [2, 3].", 3), {
    valid: true,
    references: [1, 2, 3],
    invalidReferences: [],
  });
});

test("rejects invented, zero and missing citations", () => {
  assert.equal(validateCitationReferences("A lei estabelece isto [4].", 3).valid, false);
  assert.equal(validateCitationReferences("A lei estabelece isto [0].", 3).valid, false);
  assert.equal(validateCitationReferences("A lei estabelece isto sem fonte.", 3).valid, false);
});
