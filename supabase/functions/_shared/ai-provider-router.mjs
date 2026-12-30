const DEFAULT_PROVIDER_ORDER = ["gemini", "nvidia", "zai", "groq", "openai", "cloudflare"];
const ALLOWED_PROVIDERS = new Set(DEFAULT_PROVIDER_ORDER);

export function getConfiguredAiProviders(env = {}) {
  const configured = {
    gemini: Boolean(env.GEMINI_API_KEY),
    nvidia: Boolean(env.NVIDIA_API_KEY),
    zai: Boolean(env.ZAI_API_KEY),
    groq: Boolean(env.GROQ_API_KEY),
    cloudflare: Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN),
    openai: Boolean(env.OPENAI_API_KEY)
  };
  return DEFAULT_PROVIDER_ORDER.filter((provider) => ALLOWED_PROVIDERS.has(provider) && configured[provider]);
}

export function getSynthesisProviderOrder(configuredProviders = []) {
  const priority = ["gemini", "nvidia", "zai", "groq", "openai", "cloudflare"];
  return priority.filter((provider) => configuredProviders.includes(provider));
}

export function buildProviderSourceContext(sources = [], options = {}) {
  const maxSources = Number.isInteger(options.maxSources) ? Math.max(1, Math.min(options.maxSources, 12)) : 6;
  const maxTextChars = Number.isInteger(options.maxTextChars) ? Math.max(200, Math.min(options.maxTextChars, 2400)) : 1200;
  return (Array.isArray(sources) ? sources : []).slice(0, maxSources).map((source, index) => ({
    reference: typeof source?.reference === "string" ? source.reference : "[" + (index + 1) + "]",
    diploma: String(source?.diploma ?? "").slice(0, 240),
    title: String(source?.title ?? "").slice(0, 300),
    legal_status: String(source?.legal_status ?? "").slice(0, 100),
    provision: String(source?.provision ?? "").slice(0, 120),
    heading: String(source?.heading ?? "").slice(0, 240),
    text: String(source?.text ?? "").slice(0, maxTextChars),
    official_source: String(source?.official_source ?? "").slice(0, 160),
    url: typeof source?.url === "string" && source.url.startsWith("https://") ? source.url : ""
  }));
}

export function getGroqResearchModels(env = {}) {
  const primary = typeof env.GROQ_MODEL === "string" && env.GROQ_MODEL.trim()
    ? env.GROQ_MODEL.trim()
    : "openai/gpt-oss-20b";
  return [...new Set([primary, "openai/gpt-oss-20b"])];
}

export function extractOpenAiCompatibleResponse(payload) {
  const message = payload?.choices?.[0]?.message;
  const answer = typeof message?.content === "string" ? message.content.trim() : "";
  const citations = [];
  const seen = new Set();
  const citationItems = [
    ...(Array.isArray(message?.citations) ? message.citations : []),
    ...(Array.isArray(message?.annotations) ? message.annotations.map((item) => ({
      title: item?.url_citation?.title,
      url: item?.url_citation?.url
    })) : [])
  ];
  for (const item of citationItems) {
    const url = typeof item?.url === "string" ? item.url : "";
    if (!url.startsWith("https://") || seen.has(url)) continue;
    seen.add(url);
    citations.push({
      title: typeof item.title === "string" ? item.title.slice(0, 300) : url,
      url
    });
  }
  return { answer, citations };
}

// Hosted NVIDIA NIM model; override only when a model is explicitly configured.
export function getNvidiaModel(env = {}) {
  return env.NVIDIA_MODEL || "nvidia/nemotron-3.5-lightning-30b-a3b";
}


export function getOpenAiModel(env = {}) {
  return typeof env.OPENAI_MODEL === "string" && env.OPENAI_MODEL.trim()
    ? env.OPENAI_MODEL.trim()
    : "gpt-6.3-astra";
}

export function extractResponsesApiResponse(payload) {
  const answer = typeof payload?.output_text === "string"
    ? payload.output_text.trim()
    : (Array.isArray(payload?.output) ? payload.output : [])
      .filter((item) => item?.type === "message" && item?.role === "assistant")
      .flatMap((item) => Array.isArray(item.content) ? item.content : [])
      .filter((item) => item?.type === "output_text" && typeof item.text === "string")
      .map((item) => item.text.trim())
      .filter(Boolean)
      .join("\n");
  const citations = [];
  const seen = new Set();
  for (const output of Array.isArray(payload?.output) ? payload.output : []) {
    for (const item of Array.isArray(output?.content) ? output.content : []) {
      for (const annotation of Array.isArray(item?.annotations) ? item.annotations : []) {
        const url = typeof annotation?.url === "string" ? annotation.url : "";
        if (!url.startsWith("https://") || seen.has(url)) continue;
        seen.add(url);
        citations.push({ title: typeof annotation.title === "string" ? annotation.title.slice(0, 300) : url, url });
      }
    }
  }
  return { answer, citations };
}

export function extractGeminiInteraction(payload) {
  const answerParts = [];
  const citations = [];
  const seen = new Set();
  for (const step of Array.isArray(payload?.steps) ? payload.steps : []) {
    if (step?.type !== "model_output") continue;
    for (const block of Array.isArray(step.content) ? step.content : []) {
      if (block?.type !== "text" || typeof block.text !== "string") continue;
      if (block.text.trim()) answerParts.push(block.text.trim());
      for (const annotation of Array.isArray(block.annotations) ? block.annotations : []) {
        const url = typeof annotation?.url === "string" ? annotation.url : "";
        if (!url.startsWith("https://") || seen.has(url)) continue;
        seen.add(url);
        citations.push({ title: typeof annotation.title === "string" ? annotation.title.slice(0, 300) : url, url });
      }
    }
  }
  return {
    answer: answerParts.join("\n").trim() || (typeof payload?.output_text === "string" ? payload.output_text.trim() : ""),
    citations
  };
}
