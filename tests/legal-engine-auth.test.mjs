import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../supabase/functions/decreto-legal-engine/index.ts", import.meta.url),
  "utf8"
);

test("validates user JWTs through Supabase server context", () => {
  assert.match(source, /createSupabaseContext/);
  assert.match(source, /auth:\s*["']user["']/);
  assert.match(source, /context\.userClaims\?\.id/);
});

test("executes quota with the internal admin client and search with user RLS", () => {
  assert.match(source, /context\.supabaseAdmin\.rpc\(\s*["']consume_legal_query_quota["']/);
  assert.match(source, /p_user_id:\s*userId/);
  assert.match(source, /context\.supabase\.rpc\(\s*["']search_legal_provisions["']/);
});
