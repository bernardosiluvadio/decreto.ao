import test from "node:test";
import assert from "node:assert/strict";
import { askLegalQuestion } from "../src/lib/legal-engine-client.js";

function fakeClient({ session = null, sessionError = null, signInError = null, invokeData = { answer: "Resposta fundada.", sources: [], sourceCount: 0, aiConfigured: true }, invokeError = null } = {}) {
  const calls = { signIn: 0, invoke: [] };
  return {
    calls,
    auth: {
      getSession: async () => ({ data: { session }, error: sessionError }),
      signInAnonymously: async () => {
        calls.signIn += 1;
        return { data: { session: { access_token: "anonymous-session-token" } }, error: signInError };
      }
    },
    functions: {
      invoke: async (name, options) => {
        calls.invoke.push({ name, options });
        return { data: invokeData, error: invokeError };
      }
    }
  };
}

test("rejects a blank legal question before contacting the client", async () => {
  const client = fakeClient();
  await assert.rejects(() => askLegalQuestion({ client, query: "  " }), /pergunta jurídica/i);
  assert.equal(client.calls.invoke.length, 0);
});

test("starts an anonymous Supabase session and invokes the new engine", async () => {
  const client = fakeClient();
  const result = await askLegalQuestion({
    client,
    query: "  Que normas regulam o registo criminal?  ",
    history: [{ role: "user", content: "Pergunta anterior" }, { role: "system", content: "descartar" }]
  });
  assert.equal(client.calls.signIn, 1);
  assert.equal(client.calls.invoke[0].name, "decreto-legal-engine");
  assert.equal(client.calls.invoke[0].options.body.query, "Que normas regulam o registo criminal?");
  assert.deepEqual(client.calls.invoke[0].options.body.history, [{ role: "user", content: "Pergunta anterior" }]);
  assert.equal(result.answer, "Resposta fundada.");
});

test("reuses an existing session without creating another anonymous user", async () => {
  const client = fakeClient({ session: { access_token: "existing-session-token" } });
  await askLegalQuestion({ client, query: "Qual é a lei aplicável?" });
  assert.equal(client.calls.signIn, 0);
  assert.equal(client.calls.invoke.length, 1);
});

test("surfaces a safe message returned by the Edge Function", async () => {
  const client = fakeClient({ invokeData: { error: "Limite horário atingido." } });
  await assert.rejects(() => askLegalQuestion({ client, query: "Consultar lei" }), /Limite horário atingido/i);
});

test("rejects missing Supabase configuration", async () => {
  await assert.rejects(() => askLegalQuestion({ client: null, query: "Consultar lei" }), /não está configurado/i);
});

test("distinguishes an available AI key from an AI call that was not needed", async () => {
  const client = fakeClient({
    invokeData: {
      answer: "Ainda não há documentos validados.",
      sources: [],
      sourceCount: 0,
      aiConfigured: true,
      aiInvoked: false
    }
  });
  const result = await askLegalQuestion({ client, query: "Consultar uma norma" });
  assert.equal(result.aiConfigured, true);
  assert.equal(result.aiInvoked, false);
});


test("aborts a legal query that does not return before the timeout", async () => {
  const client = fakeClient();
  client.functions.invoke = (_name, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  });
  await assert.rejects(
    () => askLegalQuestion({ client, query: "Que lei regula as relações jurídico-laborais?", timeoutMs: 15 }),
    /tempo limite|demorou demasiado/i
  );
  assert.equal(client.calls.signIn, 1);
});
