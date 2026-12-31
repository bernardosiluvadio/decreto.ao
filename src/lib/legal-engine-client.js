export async function askLegalQuestion({ client, query, history = [], timeoutMs: requestedTimeoutMs }) {
  const question = typeof query === "string" ? query.trim().slice(0, 500) : "";
  if (!question) throw new TypeError("Escreva a sua pergunta jurídica.");
  if (!client) throw new Error("O motor jurídico não está configurado neste ambiente.");

  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw new Error("Não foi possível verificar a sessão de consulta.");

  let session = sessionData?.session;
  if (!session) {
    const { data, error } = await client.auth.signInAnonymously();
    if (error) {
      throw new Error("Não foi possível iniciar uma sessão de consulta. Active o acesso anónimo em Supabase > Authentication > Sign In / Providers.");
    }
    session = data?.session;
  }

  if (!session?.access_token) {
    throw new Error("A sessão jurídica não recebeu um token de acesso válido.");
  }

  const safeHistory = Array.isArray(history)
    ? history.slice(-8).flatMap((item) => {
        const role = item?.role;
        const content = typeof item?.content === "string" ? item.content.trim().slice(0, 1500) : "";
        return content && (role === "user" || role === "assistant") ? [{ role, content }] : [];
      })
    : [];

  const timeoutMs = Number.isFinite(requestedTimeoutMs) ? Math.max(1, requestedTimeoutMs) : 90_000;
  const controller = new AbortController();
  let timeoutId;
  let timedOut = false;
  let invocation;
  try {
    invocation = await Promise.race([
      client.functions.invoke("decreto-legal-engine", {
        body: { query: question, history: safeHistory },
        signal: controller.signal
      }),
      new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
          timedOut = true;
          controller.abort();
          reject(new Error("A consulta demorou demasiado e foi interrompida. Tente novamente."));
        }, timeoutMs);
      })
    ]);
  } catch (cause) {
    if (timedOut) throw new Error("A consulta demorou demasiado e foi interrompida. Tente novamente.");
    if (cause instanceof Error && cause.name === "AbortError") {
      throw new Error("A consulta foi interrompida. Tente novamente.");
    }
    throw cause;
  } finally {
    clearTimeout(timeoutId);
  }

  const { data, error } = invocation;

  if (error) {
    let message = "Não foi possível concluir a consulta jurídica.";
    if (error.context && typeof error.context.json === "function") {
      try {
        const payload = await error.context.json();
        if (typeof payload?.error === "string") message = payload.error;
      } catch {
        // Keep the safe generic error when the response body is not JSON.
      }
    }
    throw new Error(message);
  }

  if (data?.error) throw new Error(String(data.error));
  if (typeof data?.answer !== "string" || !data.answer.trim()) {
    throw new Error("O motor jurídico devolveu uma resposta vazia.");
  }

  return {
    answer: data.answer.trim(),
    sources: Array.isArray(data.sources) ? data.sources : [],
    aiConfigured: data.aiConfigured === true,
    aiInvoked: data.aiInvoked === true,
    sourceCount: Number.isFinite(data.sourceCount) ? data.sourceCount : 0
  };
}
