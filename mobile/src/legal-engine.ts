import { supabase } from "./supabase";

export type LegalSource = {
  reference?: string;
  diploma?: string;
  title?: string;
  provision?: string;
  heading?: string;
  legal_status?: string;
  text?: string;
  official_source?: string;
  url?: string;
};

export type LegalAnswer = {
  answer: string;
  sources: LegalSource[];
  aiConfigured: boolean;
  aiInvoked: boolean;
  sourceCount: number;
};

export async function askLegalQuestion(query: string): Promise<LegalAnswer> {
  const question = query.trim().slice(0, 500);
  if (!question) throw new Error("Escreva a sua pergunta jurídica.");
  if (!supabase) {
    throw new Error("A ligação ao serviço jurídico ainda não está configurada. Verifique as variáveis públicas do Supabase.");
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error("Não foi possível verificar a sessão de consulta.");

  let session = sessionData.session;
  if (!session) {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) {
      throw new Error("Não foi possível iniciar uma sessão. Confirme se o acesso anónimo está activo no Supabase Authentication.");
    }
    session = data.session;
  }
  if (!session?.access_token) throw new Error("A sessão jurídica não recebeu um token de acesso válido.");

  const { data, error } = await supabase.functions.invoke("decreto-legal-engine", {
    body: { query: question, history: [] },
  });

  if (error) {
    let message = "Não foi possível concluir a consulta jurídica.";
    const context = error.context as { json?: () => Promise<{ error?: string }> } | undefined;
    if (context && typeof context.json === "function") {
      try {
        const payload = await context.json();
        if (typeof payload?.error === "string") message = payload.error;
      } catch {
        // Keep the generic message when the response body is not JSON.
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
    sourceCount: Number.isFinite(data.sourceCount) ? data.sourceCount : 0,
  };
}
