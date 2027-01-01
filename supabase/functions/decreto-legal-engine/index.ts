import { createSupabaseContext } from "npm:@supabase/server@1";
import {
  isAllowedOrigin,
  readBoundedBody,
  RequestBodyTooLargeError
} from "../_shared/request-security.mjs";
import { normalizeLegalSearchQuery, buildLegalSearchQueries } from "../_shared/legal-query.mjs";
import { getConfiguredAiProviders, getSynthesisProviderOrder, getGroqResearchModels, buildProviderSourceContext, getNvidiaModel, extractOpenAiCompatibleResponse } from "../_shared/ai-provider-router.mjs";
import { buildLegalResearchPrompt } from "../_shared/legal-research-prompt.mjs";
import { buildEvidenceOnlyAnswer } from "../_shared/legal-evidence-fallback.mjs";
import { getKnownAngolanLegalSource, buildKnownAngolanLegalAnswer } from "../_shared/angolan-official-legal-sources.mjs";
import { fetchIrpsArticleSources, buildIrpsArticleAnswer } from "../_shared/irps-article-retrieval.mjs";

const DEFAULT_ALLOWED_ORIGINS = ["https://decretoao.vercel.app"];
const MAX_REQUEST_BYTES = 32 * 1024;
const AI_TIMEOUT_MS = 7_000;

const PROVIDER_FETCH_TIMEOUT_MS = 6_000;

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}, timeoutMs = PROVIDER_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const signals = [init.signal, controller.signal].filter(Boolean) as AbortSignal[];
  const signal = signals.length > 1 ? AbortSignal.any(signals) : signals[0];
  try {
    return await fetch(input, { ...init, signal });
  } finally {
    clearTimeout(timeoutId);
  }
}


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
      const response = await fetchWithTimeout("https://integrate.api.nvidia.com/v1/chat/completions", {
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
    const searchResults = await Promise.all(searchQueries.map(async (searchQuery) => {
      const { data: rows, error } = await context.supabase.rpc(
        "search_legal_provisions",
        { p_query: searchQuery, p_limit: 10 }
      );
      if (error) {
        console.error("[decreto-legal-engine] legal search failed:", error.message);
        return { rows: [], error };
      }
      return { rows: Array.isArray(rows) ? rows : [], error: null };
    }));
    const searchError = searchResults.find((result) => result.error)?.error ?? null;
    const seenRows = new Set<string>();
    for (const result of searchResults) {
      for (const row of result.rows) {
        const key = String(row?.id ?? [row?.version_id, row?.provision_number, row?.heading].join("|"));
        if (seenRows.has(key)) continue;
        seenRows.add(key);
        collectedRows.push(row);
        if (collectedRows.length >= 30) break;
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
      GEMINI_API_KEY: Deno.env.get("GEMINI_API_KEY"),
      CLOUDFLARE_ACCOUNT_ID: Deno.env.get("CLOUDFLARE_ACCOUNT_ID"),
      CLOUDFLARE_API_TOKEN: Deno.env.get("CLOUDFLARE_API_TOKEN"),
      ZAI_API_KEY: Deno.env.get("ZAI_API_KEY"),
      NVIDIA_API_KEY: Deno.env.get("NVIDIA_API_KEY"),
    });
    const references = sourceContext(sources);

    // Keep the official publication discoverable and return the requested
    // article text when the internal verified corpus has not indexed it yet.
    const officialSource = getKnownAngolanLegalSource(query);
    const hasMatchingIrpsCorpusSource = references.some((reference) => /12\/26|IRPS/i.test(String(reference.diploma) + " " + String(reference.title)));
    if (officialSource && !hasMatchingIrpsCorpusSource) {
        try {
          const articleSources = await fetchIrpsArticleSources(query);
          return json(request, {
            answer: buildIrpsArticleAnswer(articleSources, query),
            sources: articleSources,
            sourceCount: articleSources.length,
            internalSourceCount: 0,
            externalSourceCount: articleSources.length,
            aiConfigured: configuredProviders.length > 0,
            aiInvoked: false,
            searchMode: "official_irps_article_text_fallback",
            researchStatus: "official_articles_retrieved",
            partialResults: false,
            sourceValidation: "official_publication_metadata_confirmed_secondary_transcription_not_independently_verified",
            textValidationStatus: "secondary_transcription_not_independently_verified",
            legalStatusConfirmed: true,
            webSearchEnabled: false
          });
        } catch (articleError) {
          console.error("[decreto-legal-engine] IRPS article retrieval failed:", articleError instanceof Error ? articleError.message : "unknown");
          return json(request, {
            answer: buildKnownAngolanLegalAnswer(officialSource) +
              "\n\n**Texto dos artigos:** A transcrição integral não ficou disponível nesta tentativa. Consulte a edição oficial do Diário da República.",
            sources: [officialSource],
            sourceCount: 1,
            internalSourceCount: 0,
            externalSourceCount: 1,
            aiConfigured: configuredProviders.length > 0,
            aiInvoked: false,
            searchMode: "official_gazette_registry_fallback",
            researchStatus: "official_source_identified_article_text_unavailable",
            partialResults: true,
            sourceValidation: "official_publication_metadata_confirmed",
            legalStatusConfirmed: true,
            webSearchEnabled: false
          });
        }
      }
    const researchReferences = buildProviderSourceContext(references, { maxSources: 5, maxTextChars: 900 });
    const synthesisReferences = buildProviderSourceContext(references, { maxSources: 8, maxTextChars: 1400 });
    if (references.length === 0 && configuredProviders.includes("groq")) {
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
          groqResponse = await fetchWithTimeout("https://api.groq.com/openai/v1/chat/completions", {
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


    // Groq, Z.A.I., NVIDIA and Cloudflare are ordered synthesis fallbacks; they may only
    // answer from validated internal corpus passages, never invent Web sources.
    if (references.length && configuredProviders.some((provider) => provider === "cloudflare" || provider === "zai" || provider === "nvidia" || provider === "gemini" || provider === "groq")) {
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
      const synthesisStartedAt = Date.now();
      const synthesisBudgetMs = 9_000;
      for (const provider of getSynthesisProviderOrder(configuredProviders)) {
        if (!configuredProviders.includes(provider)) continue;
        const providerTimeoutMs = Math.min(3_000, synthesisBudgetMs - (Date.now() - synthesisStartedAt));
        if (providerTimeoutMs <= 0) {
          console.warn("[decreto-legal-engine] synthesis time budget exhausted; using evidence fallback");
          break;
        }
        try {
          let answer = "";
          let model = "";
          if (provider === "cloudflare") {
            model = Deno.env.get("CLOUDFLARE_MODEL") || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
            const response = await fetchWithTimeout(
              "https://api.cloudflare.com/client/v4/accounts/" + Deno.env.get("CLOUDFLARE_ACCOUNT_ID") + "/ai/run/" + model,
              {
                method: "POST",
                headers: { "Authorization": "Bearer " + Deno.env.get("CLOUDFLARE_API_TOKEN"), "Content-Type": "application/json" },
                body: JSON.stringify({ messages: synthesisMessages })
              }, providerTimeoutMs);
            if (!response.ok) {
              console.error("[decreto-legal-engine] Cloudflare AI failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const payload = await response.json();
            answer = typeof payload?.result?.response === "string" ? payload.result.response.trim() : "";
          } else if (provider === "groq") {
            model = Deno.env.get("GROQ_MODEL") || "openai/gpt-oss-20b";
            const response = await fetchWithTimeout("https://api.groq.com/openai/v1/chat/completions", {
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
            }, providerTimeoutMs);
            if (!response.ok) {
              console.error("[decreto-legal-engine] Groq corpus synthesis failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const extracted = extractOpenAiCompatibleResponse(await response.json());
            answer = extracted.answer;
          } else if (provider === "gemini") {
            model = Deno.env.get("GEMINI_MODEL") || "gemini-2.5-flash";
            const response = await fetchWithTimeout("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + Deno.env.get("GEMINI_API_KEY"),
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ model, messages: synthesisMessages, temperature: 0.1, max_tokens: 6000 })
            }, providerTimeoutMs);
            if (!response.ok) {
              console.error("[decreto-legal-engine] Gemini synthesis failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const extracted = extractOpenAiCompatibleResponse(await response.json());
            answer = extracted.answer;
          } else if (provider === "nvidia") {
            model = getNvidiaModel({ NVIDIA_MODEL: Deno.env.get("NVIDIA_MODEL") });
            const response = await fetchWithTimeout("https://integrate.api.nvidia.com/v1/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + Deno.env.get("NVIDIA_API_KEY"),
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ model, messages: synthesisMessages, temperature: 0.1, max_tokens: 6000 })
            }, providerTimeoutMs);
            if (!response.ok) {
              console.error("[decreto-legal-engine] NVIDIA NIM synthesis failed:", response.status, (await response.text()).slice(0, 400));
              continue;
            }
            const extracted = extractOpenAiCompatibleResponse(await response.json());
            answer = extracted.answer;
          } else {
            model = Deno.env.get("ZAI_MODEL") || "glm-4.7-flash";
            const response = await fetchWithTimeout("https://api.z.ai/api/paas/v4/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + Deno.env.get("ZAI_API_KEY"),
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ model, messages: synthesisMessages, temperature: 0.1, max_tokens: 6000 })
            }, providerTimeoutMs);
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
        ? "A pesquisa documental não encontrou uma disposição validada e a pesquisa Web não ficou disponível nesta tentativa. Reformule com termos mais específicos ou tente novamente. Nenhum artigo foi inventado."
        : configuredProviders.length
          ? "Não foram encontradas disposições internas validadas para esta pergunta. A consulta externa não ficou disponível; nenhum artigo foi inventado."
          : "A pesquisa documental não encontrou disposições validadas. Nenhum fornecedor externo de pesquisa está disponível nesta configuração.",
      sources: [], sourceCount: 0, aiConfigured: configuredProviders.length > 0,
      aiInvoked: groqInvoked, searchMode: "no_validated_sources",
      searchQuery: query, webSearchEnabled: false,
      researchStatus: searchError ? "internal_search_failed_external_unavailable" : "no_validated_match_external_unavailable",
      internalSearchFailed: Boolean(searchError),
      externalResearchAttempted: Boolean(groqInvoked),
      sourceValidation: "no_validated_sources"
    });

    const synthesisConfigured = configuredProviders.some((provider) =>
      provider === "groq" || provider === "gemini" || provider === "zai" || provider === "nvidia" || provider === "cloudflare"
    );
    const evidenceAnswer = buildEvidenceOnlyAnswer(references);
    if (evidenceAnswer) {
      console.warn("[decreto-legal-engine] AI synthesis unavailable; returning evidence-only answer", {
        configuredProviders,
        sourceCount: references.length
      });
      return json(request, {
        answer: evidenceAnswer,
        sources: references,
        sourceCount: references.length,
        internalSourceCount: references.length,
        externalSourceCount: 0,
        aiConfigured: configuredProviders.length > 0,
        aiInvoked: groqInvoked,
        configuredProviders,
        synthesisConfigured,
        synthesisStatus: "provider_failed_evidence_fallback",
        searchMode: "evidence_only_fallback",
        fallbackMode: "evidence_only",
        partialResults: true,
        sourceValidation: "unverified_internal_only",
        legalStatusConfirmed: false,
        webSearchEnabled: false
      });
    }
    return json(request, {
      answer: synthesisConfigured
        ? "Foram recuperadas referências do corpus, mas os fornecedores de síntese configurados não conseguiram produzir uma resposta nesta tentativa. Consulte as referências e tente novamente; a falha foi registada para diagnóstico."
        : "A pesquisa documental encontrou disposições no corpus interno, mas não existe um fornecedor de síntese do corpus disponível. Configure Groq, Gemini, Z.AI, NVIDIA NIM ou Cloudflare Workers AI nos segredos da Edge Function.",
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
      aiConfigured: Boolean(Deno.env.get("GROQ_API_KEY") || Deno.env.get("GEMINI_API_KEY") || Deno.env.get("ZAI_API_KEY") || Deno.env.get("NVIDIA_API_KEY") || (Deno.env.get("CLOUDFLARE_ACCOUNT_ID") && Deno.env.get("CLOUDFLARE_API_TOKEN"))),
      aiInvoked: groqInvoked
    }, 500);
  }
});
