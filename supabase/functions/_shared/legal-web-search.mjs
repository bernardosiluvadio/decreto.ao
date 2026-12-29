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

export function buildOfficialLegalWebFetchTool() {
  return {
    type: "web_fetch_20250910",
    name: "web_fetch",
    max_uses: 2,
    citations: { enabled: true },
    max_content_tokens: 30000,
  };
}

export function buildOfficialLegalWebSearchTool() {
  return {
    type: "web_search_20250305",
    name: "web_search",
    max_uses: 5,
  };
}

function isAllowedLegalUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const hostname = url.hostname.toLowerCase();
    return true;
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
    const title = typeof candidate.title === "string" ? candidate.title.slice(0, 300) : "Documento jurídico localizado";
    const excerpt = typeof candidate.cited_text === "string" ? candidate.cited_text.slice(0, 1200) : "";
    const hostname = new URL(url).hostname;
    const isThirdSeries = /iii[-_/ ]?serie|terceira[-_/ ]?serie/i.test(url.pathname + url.search) || /iii.?s[eé]rie|terceira s[eé]rie/i.test(title);
    const sourceAuthority = isThirdSeries ? "Imprensa Nacional — III Série (referência Web, não ingerida)" : url.includes("diariodarepublica.gov.ao")
      ? "Diário da República Online"
      : url.includes("parlamento.ao")
        ? "Assembleia Nacional / Biblioteca Digital"
        : hostname;
    found.set(url, {
      reference: "[" + (found.size + 1) + "]",
      diploma: title,
      title,
      legal_status: "por confirmar",
      publication_date: null,
      effective_from: null,
      effective_until: null,
      provision: "Referência externa — por validar",
      heading: "",
      text: excerpt || "A referência foi localizada numa fonte institucional autorizada, mas o texto integral ainda não foi validado no corpus jurídico.",
      official_source: sourceAuthority,
      url,
      excerpt,
      pageAge: typeof candidate.page_age === "string" ? candidate.page_age : null,
      sourceAuthority: url.includes("diariodarepublica.gov.ao")
        ? "official_gazette_domain"
        : url.includes("parlamento.ao")
          ? "parliamentary_repository"
          : url.includes("oaa.ao")
            ? "professional_secondary_index"
            : url.includes("tribunalsupremo.ao") || url.includes("tribunalconstitucional.ao")
              ? "judicial_institutional_copy"
              : "official_institutional_domain",
      validationStatus: "not_validated",
      ingestionStatus: isThirdSeries ? "excluded_from_ingestion" : "web_reference_only",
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

  return [...found.values()].slice(0, 20);
}

export function extractLegalWebAnswer(content) {
  return (Array.isArray(content) ? content : [])
    .filter((block) => block?.type === "text" && typeof block.text === "string")
    .map((block) => block.text.trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}
