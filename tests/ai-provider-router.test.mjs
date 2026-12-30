test("prioritises NVIDIA, Z.ai, Groq, OpenAI and Cloudflare in the intended order", () => {
  const providers = getConfiguredAiProviders({
    NVIDIA_API_KEY: "configured",
    ZAI_API_KEY: "configured",
    GROQ_API_KEY: "configured",
    OPENAI_API_KEY: "configured",
    CLOUDFLARE_ACCOUNT_ID: "account",
    CLOUDFLARE_API_TOKEN: "configured"
  });

  assert.deepEqual(providers, [
    "nvidia",
    "zai",
    "groq",
    "openai",
    "cloudflare"
  ]);
});