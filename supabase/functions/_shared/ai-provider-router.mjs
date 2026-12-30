const DEFAULT_PROVIDER_ORDER = ["nvidia", "zai", "groq", "cloudflare"];
const ALLOWED_PROVIDERS = new Set(DEFAULT_PROVIDER_ORDER);

export function getConfiguredAiProviders(env = {}) {
  const configured = {
    nvidia: Boolean(env.NVIDIA_API_KEY),
    zai: Boolean(env.ZAI_API_KEY),
    groq: Boolean(env.GROQ_API_KEY),
    cloudflare: Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN)
  };
  return DEFAULT_PROVIDER_ORDER.filter((provider) => ALLOWED_PROVIDERS.has(provider) && configured[provider]);
}

export function getSynthesisProviderOrder(configuredProviders = []) {
  const priority = ["nvidia", "zai", "cloudflare"];
  return priority.filter((provider) => configuredProviders.includes(provider));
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
  return env.NVIDIA_MODEL || "nvidia/nemotron-3-super-120b-a12b";
}
