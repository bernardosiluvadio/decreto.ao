const DEFAULT_PROVIDER_ORDER = ["groq", "gemini", "cloudflare", "openrouter", "zai", "nvidia"];
const ALLOWED_PROVIDERS = new Set(DEFAULT_PROVIDER_ORDER);

export function getGroqResearchModels(env = {}) {
  const primary = typeof env.GROQ_MODEL === "string" && env.GROQ_MODEL.trim()
    ? env.GROQ_MODEL.trim()
    : "openai/gpt-oss-20b";
  return [...new Set([primary, "openai/gpt-oss-20b"])];
}

export function getConfiguredAiProviders(env = {}) {
  const requested = DEFAULT_PROVIDER_ORDER;
  const configured = {
    groq: Boolean(env.GROQ_API_KEY),
    gemini: Boolean(env.GEMINI_API_KEY),
    cloudflare: Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN),
    openrouter: Boolean(env.OPENROUTER_API_KEY),
    zai: Boolean(env.ZAI_API_KEY),
    nvidia: Boolean(env.NVIDIA_API_KEY)
  };
  const seen = new Set();
  return requested.filter((provider) => {
    if (!ALLOWED_PROVIDERS.has(provider) || !configured[provider] || seen.has(provider)) return false;
    seen.add(provider);
    return true;
  });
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
        citations.push({
          title: typeof annotation.title === "string" ? annotation.title.slice(0, 300) : url,
          url
        });
      }
    }
  }
  const answer = answerParts.join("\n").trim() ||
    (typeof payload?.output_text === "string" ? payload.output_text.trim() : "");
  return { answer, citations };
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

// Hosted NVIDIA NIM model currently listed in the official LLM API catalogue.
export function getNvidiaModel(env = {}) {
  return env.NVIDIA_MODEL || "nvidia/nemotron-3-super-120b-a12b";
}
