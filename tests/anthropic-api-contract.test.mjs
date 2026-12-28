import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../supabase/functions/decreto-legal-engine/index.ts", import.meta.url),
  "utf8"
);

test("uses the official Anthropic Messages API and configured Sonnet model", () => {
  assert.match(source, /https:\/\/api\.anthropic\.com\/v1\/messages/);
  assert.match(source, /anthropic-version": "2026-10-21"/);
  assert.match(source, /ANTHROPIC_API_KEY/);
  assert.match(source, /claude-sonnet-5-6/);
});

test("omits unsupported sampling parameters for Claude Sonnet 5.6", () => {
  assert.doesNotMatch(source, /\b(?:temperature|top_p|top_k)\s*:/);
});

test("does not ship a temporary provider diagnostic route", () => {
  assert.doesNotMatch(source, /__decreto_anthropic_healthcheck__/);
  assert.doesNotMatch(source, /TEMPORARY PROVIDER CHECK/);
});
