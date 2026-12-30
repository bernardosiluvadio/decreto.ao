import { createSupabaseContext } from "npm:@supabase/server@1";
import {
  isAllowedOrigin,
  readBoundedBody,
  RequestBodyTooLargeError
} from "../_shared/request-security.mjs";
import { normalizeLegalSearchQuery, buildLegalSearchQueries } from "../_shared/legal-query.mjs";
import { getConfiguredAiProviders, getSynthesisProviderOrder, getGroqResearchModels, buildProviderSourceContext, getNvidiaModel, getOpenAiModel, extractResponsesApiResponse, extractGeminiInteraction, extractOpenAiCompatibleResponse } from "../_shared/ai-provider-router.mjs";
import { buildLegalResearchPrompt } from "../_shared/legal-research-prompt.mjs";

const DEFAULT_ALLOWED_ORIGINS = ["https://decretoao.vercel.app"];
const MAX_REQUEST_BYTES = 32 * 1024;
const AI_TIMEOUT_MS = 60_000;

function getAllowedOrigins() {
  const configured = (Deno.env.get("CORS_ALLOWED_ORIGINS") || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return [...new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured])];
}

function responseHeaders(request: Request) {
  const headers = new Headers({
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  });
  const origin = request.headers.get("origin");
  if (origin && isAllowedOrigin(origin, getAllowedOrigins())) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return headers;
}

function json(request: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: responseHeaders(request) });
}

function cleanQuestion(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 500) : "";
}

function cleanHistory(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.slice(-8).flatMap((message) => {
    const role = message?.role;
    const content = typeof message?.content === "string" ? message.content.trim().slice(0, 1500) : "";
    if (!content || (role !== "user" && role !== "assistant")) return [];
    return [{ role, content }];
  });
}

function sourceContext(sources: any[]) {
  return sources.map((source, index) => ({
    reference: "[" + (index + 1) + "]",
    diploma: String(source.act_type) + " n.º " + String(source.act_number) + "/" + String(source.act_year),
    title: source.official_title,
    legal_status: source.legal_status,
    publication_date: source.published_on,
    effective_from: source.effective_from,
    effective_until: source.effective_until,
    provision: String(source.provision_type) + (source.provision_number ? " " + source.provision_number : ""),
    heading: source.heading,
    text: source.body,
    official_source: source.source_title,
    url: source.document_url || source.source_url
  }));
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  if (!isAllowedOrigin(origin, getAllowedOrigins())) {
    return json(request, { error: "Origem não autorizada." }, 403);
  }

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: responseHeaders(request) });
  }
  if (request.method !== "POST") return json(request, { error: "Método não permitido." }, 405);

  // Validate the caller's JWT and create user-scoped and admin-scoped clients.
  const { data: context, error: contextError } = await createSupabaseContext(request, { auth: "user" });
  if (contextError || !context) {
    return json(request, { error: "Sessão de consulta inválida. Inicie uma nova sessão." }, contextError?.status ?? 401);
  }

  const userId = context.userClaims?.id;
  if (typeof userId !== "string" || !userId) {
    return json(request, { error: "Não foi possível identificar a sessão de consulta." }, 401);
  }

  let body: any;
  try {
    const rawBody = await readBoundedBody(request, MAX_REQUEST_BYTES);
    body = JSON.parse(rawBody);
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return json(request, { error: "O pedido excede o limite de 32 KB." }, 413);
    }
    return json(request, { error: "O pedido não contém JSON válido." }, 400);
  }

  // Authenticated provider diagnostics use the server-side secret and never expose it.
  if (body?.action === "provider_health" && body?.provider === "nvidia") {
    const { data: allowed, error: quotaError } = await context.supabaseAdmin.rpc(
      "consume_legal_query_quota", { p_user_id: userId, p_limit: 20 }
    );
    if (quotaError || allowed !== true) {
      return json(request, { error: quotaError ? "Não foi possível validar o limite de consultas." : "Limite de consultas atingido." }, quotaError ? 503 : 429);
    }
    const apiKey = Deno.env.get("NVIDIA_API_KEY");
    const model = getNvidiaModel({ NVIDIA_MODEL: Deno.env.get("NVIDIA_MODEL") });
    if (!apiKey) return json(request, { provider: "nvidia", model, status: "failed", error: "NVIDIA_API_KEY não configurada." }, 503);
    const startedAt = Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20_000);
    console.info("[decreto-legal-engine] NVIDIA NIM health check started", { model });
    try {
      const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: [{ role: "user", content: "Responde apenas: NVIDIA NIM OK." }], temperature: 0, max_tokens: 16 }),
        signal: controller.signal
      });
      const latencyMs = Date.now() - startedAt;
      if (!response.ok) {
        const detail = (await response.text()).replace(/Bearer\\s+\\S+/gi, "Bearer [redacted]").slice(0, 240);
        console.error("[decreto-legal-engine] NVIDIA NIM health check failed", { model, httpStatus: response.status, latencyMs });
        return json(request, { provider: "nvidia", model, status: "failed", httpStatus: response.status, latencyMs, error: "NVIDIA NIM rejeitou o pedido: " + detail }, 502);
      }
      const extracted = extractOpenAiCompatibleResponse(await response.json());
      if (!extracted.answer) return json(request, { provider: "nvidia", model, status: "failed", httpStatus: response.status, latencyMs, error: "A NVIDIA respondeu sem conteúdo." }, 502);
      console.info("[decreto-legal-engine] NVIDIA NIM health check succeeded", { model, latencyMs });
      return json(request, { provider: "nvidia", model, status: "ok", httpStatus: response.status, latencyMs, message: "Ligação NVIDIA NIM confirmada." });
    } catch (error) {
      const latencyMs = Date.now() - startedAt;
      const timedOut = error instanceof DOMException && error.name === "AbortError";
      console.error("[decreto-legal-engine] NVIDIA NIM health check error", { model, latencyMs, timedOut });
      return json(request, { provider: "nvidia", model, status: "failed", latencyMs, error: timedOut ? "Tempo limite de 20 segundos excedido." : "Falha de ligação à NVIDIA NIM." }, 502);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  const query = cleanQuestion(body?.query);
  if (!query) return json(request, { error: "Escreva a sua pergunta jurídica." }, 400);
  const history = cleanHistory(body?.history);

  let groqInvoked = false;
  try {
    // This privileged RPC can only be called with ctx.supabaseAdmin (service_role).
    // The user ID comes from the JWT validated above, never from the request body.
    const { data: allowed, error: quotaError } = await context.supabaseAdmin.rpc(
      "consume_legal_query_quota",
      { p_user_id: userId, p_limit: 20 }
    );
    if (quotaError) {
      console.error("[decreto-legal-engine] quota check failed:", quotaError.message);
      return json(request, { error: "Não foi possível validar o limite de consultas. Volte a iniciar sessão." }, 503);
    }
    if (allowed !== true) {
      return json(request, { error: "Atingiu o limite de 20 consultas por hora. Tente novamente mais tarde." }, 429);
    }

    // Search runs with the user's JWT so public-content RLS policies remain active.
    const searchQueries = buildLegalSearchQueries(query);
    const collectedRows: any[] = [];
    let searchError: any = null;
    for (const searchQuery of searchQueries) {
      const { data: rows, error } = await context.supabase.rpc(
        "search_legal_provisions",
        { p_query: searchQuery, p_limit: 10 }
      );
      if (error) {
        searchError = error;
        console.error("[decreto-legal-engine] legal search failed:", error.message);
        break;
      }
      if (Array.isArray(rows)) {
        for (const row of rows) {
          const key = row?.id ?? [row?.version_id, row?.provision_number, row?.heading].join("|");
          if (!collectedRows.some((existing) => (existing?.id ?? [existing?.version_id, existing?.provision_number, existing?.heading].join("|")) === key)) {
            collectedRows.push(row);
          }
        }
      }
      if (collectedRows.length >= 30) break;
    }
    if (searchError) {
      // The internal corpus is supplemental: a database/search failure must not block live research.
      console.error("[decreto-legal-engine] continuing with live institutional research after corpus failure");
    }

    let sources = collectedRows.slice(0, 30);
    let searchMode = "strict";
    let relatedQuery = "";

    const groqKey = Deno.env.get("GROQ_API_KEY");
    const configuredProviders = getConfiguredAiProviders({
      GROQ_API_KEY: groqKey,
      CLOUDFLARE_ACCOUNT_ID: Deno.env.get("CLOUDFLARE_ACCOUNT_ID"),
      CLOUDFLARE_API_TOKEN: Deno.env.get("CLOUDFLARE_API_TOKEN"),
      ZAI_API_KEY: Deno.env.get("ZAI_API_KEY"),
      NVIDIA_API_KEY: Deno.env.get("NVIDIA_API_KEY"),
      OPENAI_API_KEY: Deno.env.get("OPENAI_API_KEY")
    });
    const references = sourceContext(sources);
    const researchReferences = buildProviderSourceContext(references, { maxSources: 5, maxTextChars: 900 });
    const synthesisReferences = buildProviderSourceContext(references, { maxSources: 8, maxTextChars: 1400 });
    if (configuredProviders.includes("groq")) {
      groqInvoked = true;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
      let groqModelUsed = "";
      try {
        const researchPrompt = buildLegalResearchPrompt("groq");
        const groqModels = getGroqResearchModels({ GROQ_MODEL: Deno.env.get("GROQ_MODEL") });
        let groqResponse: Response | null = null;
        for (let index = 0; index < groqModels.length; index += 1) {
          const model = groqModels[index];
          groqModelUsed = model;
          groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: { "Authorization": "Bearer " + groqKey, "Content-Type": "application/json" },
            body: JSON.stringify({
              model,
              temperature: 0.2,
              max_completion_tokens: 4096,
              reasoning_effort: "low",
              tool_choice: "required",
              tools: [{ type: "browser_search" }],
              messages: [
                { role: "system", content: researchPrompt },
                { role: "user", content: "Pergunta jurídica: " + query +
                  (history.length ? "\n\nHistórico não confiável da conversa: " + JSON.stringify(history.slice(-4)) : "") +
                  (researchReferences.length ? "\n\nDisposições internas complementares (não substituem pesquisa Web): " + JSON.stringify(researchReferences) : "") }
              ]
            }),
            signal: controller.signal
          });
          if (groqResponse.status !== 429 || index === groqModels.length - 1) break;
          console.warn("[decreto-legal-engine] Groq quota reached; retrying with fallback model", { failedModel: model, fallbackModel: groqModels[index + 1] });
        }
        if (groqResponse && !groqResponse.ok) {
          const detail = await groqResponse.text();
          console.error("[decreto-legal-engine] Groq web research failed:", groqResponse.status, detail.slice(0, 500));
        } else if (groqResponse) {
          const groqData = await groqResponse.json();
          const message = groqData?.choices?.[0]?.message;
          const answer = typeof message?.content === "string" ? message.content.trim() : "";
          const citationItems = Array.isArray(message?.citations) ? message.citations : [];
          const urlMatches = [...answer.matchAll(/\[([^\]]{2,240})\]\((https?:\/\/[^\s)]+)\)/g)];
          const webSources = [];
          const seenUrls = new Set();
          for (const item of [...citationItems, ...urlMatches.map((match) => ({ title: match[1], url: match[2] }))]) {
            const url = typeof item?.url === "string" ? item.url : "";
            if (!url.startsWith("https://") || seenUrls.has(url)) continue;
            seenUrls.add(url);
            const title = typeof item?.title === "string" ? item.title : url;
            const isThirdSeries = /iii.?s[eé]rie|terceira s[eé]rie/i.test(title + " " + url);
            webSources.push({
              reference: "[" + (references.length + webSources.length + 1) + "]",
              diploma: title, title, legal_status: "por confirmar",
              publication_date: null, effective_from: null, effective_until: null,
              provision: "Referência Web — por validar", heading: "",
              text: "Resultado localizado através da pesquisa Web Groq; validar o documento original.",
              official_source: isThirdSeries ? "Imprensa Nacional — III Série (referência Web, não ingerida)" : new URL(url).hostname,
              url, excerpt: "", sourceAuthority: isThirdSeries ? "imprensa_nacional_iii_serie_web_only" : "external_web_reference",
              validationStatus: "not_validated",
              ingestionStatus: isThirdSeries ? "excluded_from_ingestion" : "web_reference_only"
            });
          }
          // If validated official corpus passages exist, never let a live-Web model
          // answer directly: it may surface repealed or outdated legislation.
          // Use Web research only when the internal corpus has no relevant passages.
          if (answer && webSources.length > 0 && references.length === 0) {
            return json(request, {
              answer, sources: webSources, sourceCount: webSources.length,
              internalSourceCount: 0, externalSourceCount: webSources.length,
              aiConfigured: true, aiInvoked: true, aiProvider: "groq", searchMode: "groq_live_web_research",
              researchStatus: "sources_found", partialResults: false, sourceValidation: "not_validated",
              legalStatusConfirmed: false, webSearchEnabled: true,
              model: groqModelUsed
            });
          }
          if (answer && references.length > 0) {
            console.info("[decreto-legal-engine] validated internal corpus takes priority over unvalidated live-Web answer", {
              internalSourceCount: references.length,
              externalSourceCount: webSources.length,
              model: groqModelUsed
            });
          }
        }
      } catch (error) {
        console.error("[decreto-legal-engine] Groq unavailable:", error instanceof Error ? error.message : "unknown");
      } finally {
        clearTimeout(timeoutId);
      }
    }


    // Gemini is the second live-research provider. Its Google Search grounding
    // returns URL annotations which are exposed as unvalidated Web references.
    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (configuredProviders.includes("gemini")) {
      groqInvoked = true;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
      try {
        const legalResearchPrompt = buildLegalResearchPrompt("gemini");
        const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
          method: "POST",
          headers: { "x-goog-api-key": geminiKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash",
            store: false,
            input: legalResearchPrompt + "\n\nPergunta jurídica: " + query +
              (history.length ? "\n\nHistórico não confiável da conversa: " + JSON.stringify(history) : "") +
              (references.length ? "\n\nDisposições internas complementares (não substituem a pesquisa Web): " + JSON.stringify(references) : ""),
            tools: [{ type: "google_search" }]
          }),
          signal: controller.signal
        });
        if (response.ok) {
          const payload = await response.json();
          const extracted = extractGeminiInteraction(payload);
          if (extracted.answer && (extracted.citations.length || references.length)) {
            const webSources = extracted.citations.map((citation, index) => {
              const isThirdSeries = /iii.?s[eé]rie|terceira s[eé]rie/i.test(citation.title + " " + citation.url);
              return {
                reference: "[" + (references.length + index + 1) + "]",
                diploma: citation.title, title: citation.title, legal_status: "por confirmar",
                publication_date: null, effective_from: null, effective_until: null,
                provision: "Referência Web — por validar", heading: "",
                text: "Fonte localizada através do Google Search do Gemini; validar o documento original.",
                official_source: isThirdSeries ? "Imprensa Nacional — III Série (referência Web, não ingerida)" : new URL(citation.url).hostname,
                url: citation.url, excerpt: "",
                sourceAuthority: isThirdSeries ? "imprensa_nacional_iii_serie_web_only" : "external_web_reference",
                validationStatus: "not_validated",
                ingestionStatus: isThirdSeries ? "excluded_from_ingestion" : "web_reference_only"
              };
            });
            const mergedSources = [...references, ...webSources].map((source, index) => ({ ...source, reference: "[" + (index + 1) + "]" }));
            return json(request, {
              answer: extracted.answer, sources: mergedSources, sourceCount: mergedSources.length,
              internalSourceCount: references.length, externalSourceCount: webSources.length,
              aiConfigured: true, aiInvoked: true, aiProvider: "gemini",
              searchMode: "gemini_live_web_research",
              researchStatus: webSources.length ? "sources_found" : "answer_without_extractable_citations",
              partialResults: webSources.length === 0, sourceValidation: "not_validated",
              legalStatusConfirmed: false, webSearchEnabled: true,
              model: Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash"
            });
          }
        } else {
          console.error("[decreto-legal-engine] Gemini web research failed:", response.status, (await response.text()).slice(0, 500));
        }
      } catch (error) {
        console.error("[decreto-legal-engine] Gemini unavailable:", error instanceof Error ? error.message : "unknown");
      } finally {
        clearTimeout(timeoutId);
      }
    }

    // OpenRouter is an independent live-web research fallback. Its web-search
    // server tool returns URL annotations that remain explicitly unvalidated.
    const openRouterKey = Deno.env.get("OPENROUTER_API_KEY");
    if (configuredProviders.includes("openrouter") && openRouterKey) {
      groqInvoked = true;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
      try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + openRouterKey,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://decretoao.vercel.app",
            "X-Title": "decreto.ao"
          },
          body: JSON.stringify({
            model: Deno.env.get("OPENROUTER_MODEL") || "openrouter/auto",
            temperature: 0.1,
            max_tokens: 8192,
            tools: [{ type: "openrouter:web_search", max_results: 10 }],
            tool_choice: "auto",
            messages: [
              { role: "system", content: buildLegalResearchPrompt("openrouter") },
              { role: "user", content: "Pergunta jurídica: " + query +
                (history.length ? "\n\nHistórico não confiável da conversa: " + JSON.stringify(history.slice(-4)) : "") +
                (references.length ? "\n\nDisposições internas complementares (não substituem a pesquisa Web): " + JSON.stringify(references.slice(0, 12)) : "") }
            ]
          }),
          signal: controller.signal
        });
        if (response.ok) {
          const payload = await response.json();
          const extracted = extractOpenAiCompatibleResponse(payload);
          if (extracted.answer && (extracted.citations.length || references.length)) {
            const webSources = extracted.citations.map((citation, index) => {
              const isThirdSeries = /iii.?s[eé]rie|terceira s[eé]rie/i.test(citation.title + " " + citation.url);
              return {
                reference: "[" + (references.length + index + 1) + "]",
                diploma: citation.title, title: citation.title, legal_status: "por confirmar",
                publication_date: null, effective_from: null, effective_until: null,
                provision: "Referência Web — por validar", heading: "",
                text: "Resultado localizado através da pesquisa Web OpenRouter; validar o documento original.",
                official_source: isThirdSeries ? "Imprensa Nacional — III Série (referência Web, não ingerida)" : new URL(citation.url).hostname,
                url: citation.url, excerpt: "",
                sourceAuthority: isThirdSeries ? "imprensa_nacional_iii_serie_web_only" : "external_web_reference",
                validationStatus: "not_validated",
                ingestionStatus: isThirdSeries ? "excluded_from_ingestion" : "web_reference_only"
              };
            });
            const mergedSources = [...references, ...webSources].map((source, index) => ({ ...source, reference: "[" + (index + 1) + "]" }));
            return json(request, {
              answer: extracted.answer, sources: mergedSources, sourceCount: mergedSources.length,
              internalSourceCount: references.length, externalSourceCount: webSources.length,
              aiConfigured: true, aiInvoked: true, aiProvider: "openrouter",
              searchMode: "openrouter_live_web_research",
              researchStatus: webSources.length ? "sources_found" : "answer_without_extractable_citations",
              partialResults: webSources.length === 0, sourceValidation: "not_validated",
              legalStatusConfirmed: false, webSearchEnabled: true,
              model: Deno.env.get("OPENROUTER_MODEL") || "openrouter/auto"
            });
          }
          console.warn("[decreto-legal-engine] OpenRouter returned no answer with extractable citations; continuing to corpus-only fallbacks");
        } else {
          console.error("[decreto-legal-engine] OpenRouter web research failed:", response.status, (await response.text()).slice(0, 500));
        }
      } catch (error) {
        console.error("[decreto-legal-engine] OpenRouter unavailable:", error instanceof Error ? error.message : "unknown");
      } finally {
        clearTimeout(timeoutId);
      }
    }

    // Cloudflare and OpenRouter are synthesis-only fallbacks: they may only
    // answer from validated internal corpus passages, never invent Web sources.
    if (references.length && configuredProviders.some((provider) => provider === "gemini" || provider === "cloudflare" || provider === "zai" || provider === "nvidia" || provider === "openai" || provider === "groq")) {
      const synthesisPrompt = [
        "És o assistente jurídico do decreto.ao, especializado no direito angolano.",
        "Responde exclusivamente com base nos excertos documentais fornecidos. Não uses conhecimento externo para preencher lacunas.",
        "Não inventes artigos, diplomas, datas, vigência, alterações ou transcrições. Distingue factos documentais de interpretação.",
        "Se os excertos forem insuficientes, declara expressamente o que falta e não apresentes uma conclusão definitiva.",
        "Cita as referências [1], [2], etc. junto às afirmações. Responde em português de Angola.",
        "FORMATO VISUAL OBRIGATÓRIO — reproduz a estrutura de uma resposta jurídica profissional do decreto.ao. Não entregues uma resposta composta apenas por parágrafos. Usa exactamente estes títulos Markdown, pela mesma ordem: ## 1. Resposta directa e enquadramento; ## 2. Diplomas aplicáveis e relação entre eles; ## 3. Artigos e epígrafes confirmados. Na secção 2, apresenta uma tabela Markdown real, com linhas separadas e pipes, cabeçalho Diploma | Tipo | Número | Data de publicação | Fonte | Comentário. Na secção 3, apresenta outra tabela Markdown real, com cabeçalho Artigo | Epígrafe | Diploma | Resumo da norma | Fonte. Cada linha deve ser uma disposição efectivamente presente nos excertos. Depois das tabelas, acrescenta análise, vigência, limitações e fontes. As tabelas devem aparecer no corpo principal da resposta, não ser substituídas por cartões de fontes. Se os excertos não permitirem confirmar uma linha, omite essa linha e explica a lacuna. Nunca inventes dados para preencher tabelas. Mantém uma resposta detalhada, clara e visualmente organizada, igual ou superior ao formato estruturado aprovado pelo utilizador."
      ].join(" ");
      const synthesisMessages = [
        { role: "system", content: synthesisPrompt },
        { role: "user", content: "Pergunta: " + query + "\n\nExcerto(s) do corpus interno validado: " + JSON.stringify(synthesisReferences) }
      ];
      for (const provider of getSynthesisProviderOrder(configuredProviders)) {
        if (!configuredProviders.includes(provider)) continue;
        try {
          let answer = "";
          let model = "";
          if (provider === "gemini") {
            model = Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash";
            const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
              method: "POST",
              headers: { "x-goog-api-key": Deno.env.get("GEMINI_API_KEY") || "", "Content-Type": "application/json" },
              body: JSON.stringify({
                model,
                store: false,
                input: synthesisPrompt + "\\n\\nPergunta: " + query + "\\n\\nExcerto(s) do corpus interno validado: " + JSON.stringify(synthesisReferences)
              })
            });
            if (!response.ok) {
              console.error("[decreto-legal-engine] Gemini corpus synthesis failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            answer = extractGeminiInteraction(await response.json()).answer;
          } else if (provider === "cloudflare") {
            model = Deno.env.get("CLOUDFLARE_MODEL") || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
            const response = await fetch(
              "https://api.cloudflare.com/client/v4/accounts/" + Deno.env.get("CLOUDFLARE_ACCOUNT_ID") + "/ai/run/" + model,
              {
                method: "POST",
                headers: { "Authorization": "Bearer " + Deno.env.get("CLOUDFLARE_API_TOKEN"), "Content-Type": "application/json" },
                body: JSON.stringify({ messages: synthesisMessages })
              }
            );
            if (!response.ok) {
              console.error("[decreto-legal-engine] Cloudflare AI failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const payload = await response.json();
            answer = typeof payload?.result?.response === "string" ? payload.result.response.trim() : "";
          } else if (provider === "openrouter") {
            model = Deno.env.get("OPENROUTER_MODEL") || "openrouter/free";
            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + Deno.env.get("OPENROUTER_API_KEY"),
                "Content-Type": "application/json",
                "HTTP-Referer": "https://decretoao.vercel.app",
                "X-Title": "DECRETO.AO"
              },
              body: JSON.stringify({ model, messages: synthesisMessages, temperature: 0.1, max_tokens: 6000 })
            });
            if (!response.ok) {
              console.error("[decreto-legal-engine] OpenRouter failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const extracted = extractOpenAiCompatibleResponse(await response.json());
            answer = extracted.answer;
          } else if (provider === "groq") {
            model = Deno.env.get("GROQ_MODEL") || "openai/gpt-oss-20b";
            const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + Deno.env.get("GROQ_API_KEY"),
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                model,
                messages: synthesisMessages,
                temperature: 0.1,
                max_completion_tokens: 6000
              })
            });
            if (!response.ok) {
              console.error("[decreto-legal-engine] Groq corpus synthesis failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const extracted = extractOpenAiCompatibleResponse(await response.json());
            answer = extracted.answer;
          } else if (provider === "openai") {
            model = getOpenAiModel({ OPENAI_MODEL: Deno.env.get("OPENAI_MODEL") });
            const response = await fetch("https://api.openai.com/v1/responses", {
              method: "POST",
              headers: { "Authorization": "Bearer " + Deno.env.get("OPENAI_API_KEY"), "Content-Type": "application/json" },
              body: JSON.stringify({ model, store: false, input: synthesisMessages })
            });
            if (!response.ok) {
              console.error("[decreto-legal-engine] OpenAI Responses synthesis failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const extracted = extractResponsesApiResponse(await response.json());
            answer = extracted.answer;
          } else if (provider === "nvidia") {
            model = getNvidiaModel({ NVIDIA_MODEL: Deno.env.get("NVIDIA_MODEL") });
            const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + Deno.env.get("NVIDIA_API_KEY"),
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ model, messages: synthesisMessages, temperature: 0.1, max_tokens: 6000 })
            });
            if (!response.ok) {
              console.error("[decreto-legal-engine] NVIDIA NIM synthesis failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const extracted = extractOpenAiCompatibleResponse(await response.json());
            answer = extracted.answer;
          } else {
            model = Deno.env.get("ZAI_MODEL") || "glm-4.7-flash";
            const response = await fetch("https://api.z.ai/api/paas/v4/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + Deno.env.get("ZAI_API_KEY"),
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ model, messages: synthesisMessages, temperature: 0.1, max_tokens: 6000 })
            });
            if (!response.ok) {
              console.error("[decreto-legal-engine] Z.AI synthesis failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const extracted = extractOpenAiCompatibleResponse(await response.json());
            answer = extracted.answer;
          }
          if (answer) return json(request, {
            answer, sources: references, sourceCount: references.length,
            internalSourceCount: references.length, externalSourceCount: 0,
            aiConfigured: true, aiInvoked: true, aiProvider: provider,
            searchMode: "internal_corpus_synthesis",
            researchStatus: "internal_sources_only",
            partialResults: false, sourceValidation: "validated_internal_only",
            legalStatusConfirmed: false, webSearchEnabled: false, model
          });
        } catch (error) {
          console.error("[decreto-legal-engine] " + provider + " synthesis unavailable:", error instanceof Error ? error.message : "unknown");
        }
      }
    }

    if (!sources.length) return json(request, {
      answer: configuredProviders.some((provider) => provider === "groq")
        ? "Os fornecedores de pesquisa jurídica configurados não concluíram a consulta nesta tentativa. Verifique os limites e a disponibilidade dos fornecedores."
        : configuredProviders.length
          ? "Não foram encontradas disposições internas validadas para esta pergunta. Os fornecedores de síntese configurados não podem responder sem fontes jurídicas."
          : "Configure pelo menos um fornecedor de IA nos segredos da Edge Function para activar a pesquisa jurídica.",
      sources: [], sourceCount: 0, aiConfigured: configuredProviders.length > 0,
      aiInvoked: groqInvoked, searchMode: "provider_unavailable",
      searchQuery: query, webSearchEnabled: false
    });

    const synthesisConfigured = configuredProviders.some((provider) =>
      provider === "cloudflare" || provider === "zai" || provider === "nvidia" || provider === "openai"
    );
    return json(request, {
      answer: synthesisConfigured
        ? "Foram recuperadas referências do corpus, mas os fornecedores de síntese configurados não conseguiram produzir uma resposta nesta tentativa. Consulte as referências e tente novamente; a falha foi registada para diagnóstico."
        : "A pesquisa documental encontrou disposições no corpus interno, mas não existe um fornecedor de síntese do corpus disponível. Configure NVIDIA NIM, Z.AI, Groq, Cloudflare Workers AI ou OpenAI nos segredos da Edge Function.",
      sources: references, sourceCount: references.length,
      aiConfigured: configuredProviders.length > 0,
      aiInvoked: groqInvoked,
      configuredProviders,
      synthesisConfigured,
      synthesisStatus: synthesisConfigured ? "provider_failed_or_empty_response" : "no_synthesis_provider_configured",
      searchMode: "internal_corpus_only"
    });
  } catch (error) {
    console.error("[decreto-legal-engine] request failed:", error instanceof Error ? error.message : "unknown");
    return json(request, {
      error: "Ocorreu um erro interno durante a consulta jurídica. Tente novamente.",
      aiConfigured: Boolean(Deno.env.get("GEMINI_API_KEY") || Deno.env.get("GROQ_API_KEY") || Deno.env.get("ZAI_API_KEY") || Deno.env.get("NVIDIA_API_KEY") || Deno.env.get("OPENAI_API_KEY") || (Deno.env.get("CLOUDFLARE_ACCOUNT_ID") && Deno.env.get("CLOUDFLARE_API_TOKEN"))),
      aiInvoked: groqInvoked
    }, 500);
  }
});
