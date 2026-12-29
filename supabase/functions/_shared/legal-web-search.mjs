export const OFFICIAL_LEGAL_SEARCH_DOMAINS = [
  "diariodarepublica.gov.ao",
  "gov.ao",
  "parlamento.ao",
  "tribunalconstitucional.ao",
  "tribunalsupremo.ao",
  "oaa.ao",
  "inacom.gov.ao",
  "arseg.ao",
  "maptss.gov.ao",
];

export function buildOfficialLegalWebSearchTool() {
  return {
    type: "web_search_20250305",
    name: "web_search",
    max_uses: 3,
    allowed_domains: [...OFFICIAL_LEGAL_SEARCH_DOMAINS],
  };
}

function isAllowedLegalUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const hostname = url.hostname.toLowerCase();
    return OFFICIAL_LEGAL_SEARCH_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith("." + domain),
    );
  } catch {
    return false;
  }
}

export function extractOfficialLegalWebSources(content) {
  const found = new Map();

  function add(candidate) {
    if (!candidate || typeof candidate.url !== "string" || !isAllowedLegalUrl(candidate.url)) return;
    const url = candidate.url;
    if (found.has(url)) return;
    found.set(url, {
      title: typeof candidate.title === "string" ? candidate.title.slice(0, 300) : "Documento jurídico localizado",
      url,
      excerpt: typeof candidate.cited_text === "string" ? candidate.cited_text.slice(0, 1200) : "",
      pageAge: typeof candidate.page_age === "string" ? candidate.page_age : null,
      sourceAuthority: url.includes("diariodarepublica.gov.ao") ? "official_gazette_domain" : url.includes("parlamento.ao") ? "parliamentary_repository" : "official_institutional_domain",
      validationStatus: "not_validated",
    });
  }

  for (const block of Array.isArray(content) ? content : []) {
    for (const citation of Array.isArray(block?.citations) ? block.citations : []) add(citation);
    if (block?.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const result of block.content) add(result);
    }
    if (Array.isArray(block?.search_results)) {
      for (const result of block.search_results) add(result);
    }
  }

  return [...found.values()].slice(0, 10);
}

export function extractLegalWebAnswer(content) {
  return (Array.isArray(content) ? content : [])
    .filter((block) => block?.type === "text" && typeof block.text === "string")
    .map((block) => block.text.trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}
