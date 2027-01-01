function fold(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-PT")
    .replace(/[^\p{L}\p{N}/.º°-]+/gu, " ")
    .trim();
}

const IRPS_TERMS = [
  /\birps\b/u,
  /\b12\s*\/\s*26\b/u,
  /imposto sobre os rendimentos das pessoas singulares/u,
  /codigo do imposto sobre os rendimentos/u
];

const OFFICIAL_READER_URL = "https://diariodarepublica.gov.ao/dr/i-serie/2026/246/ler";
const OFFICIAL_PDF_URL = "https://diariodarepublica.gov.ao/dr/i-serie/2026/246/download";

export function getKnownAngolanLegalSource(query) {
  const normalized = fold(query);
  if (!normalized || /\b(mocambique|mozambique|portugal|brasil)\b/u.test(normalized)) return null;
  if (!IRPS_TERMS.some((pattern) => pattern.test(normalized))) return null;

  const articleMatch = normalized.match(/\b(?:artigo|art\.?|art)\s*(\d{1,3})\b/u);
  const requestedArticle = articleMatch?.[1] ?? null;
  const articleNote = requestedArticle
    ? "Foi identificado um pedido de consulta do artigo " + requestedArticle + ". O texto integral no Diário da República deve ser consultado; a referência não substitui a transcrição nem confirma o conteúdo do artigo; esta referência de fallback não substitui a transcrição nem confirma o conteúdo do artigo."
    : "A Lei n.º 12/26 aprova o Código do Imposto sobre os Rendimentos das Pessoas Singulares (IRPS).";

  return {
    reference: "[1]",
    act_type: "Lei",
    act_number: "12/26",
    act_year: "2026",
    diploma: "Lei n.º 12/26, de 29 de Dezembro",
    title: "Código do Imposto sobre os Rendimentos das Pessoas Singulares (IRPS)",
    official_title: "Lei n.º 12/26 — Código do Imposto sobre os Rendimentos das Pessoas Singulares",
    legal_status: "em vigor",
    publication_date: "2026-12-29",
    published_on: "2026-12-29",
    effective_from: "2027-01-01",
    effective_until: null,
    provision: requestedArticle ? "Artigo " + requestedArticle + " — consultar texto oficial" : "Diploma integral",
    provision_type: requestedArticle ? "Artigo" : "Lei",
    provision_number: requestedArticle,
    heading: "Aprovação do Código do IRPS",
    text: articleNote + " Consulte a edição oficial do Diário da República, I Série, n.º 246, de 29 de Dezembro de 2026.",
    body: articleNote,
    official_source: "Diário da República Online — Jornal Oficial da República de Angola, I Série n.º 246",
    source_title: "Diário da República Online — I Série n.º 246",
    source_url: OFFICIAL_READER_URL,
    document_url: OFFICIAL_PDF_URL,
    url: OFFICIAL_READER_URL,
    jurisdiction: "AO",
    sourceAuthority: "official_gazette_domain",
    validationStatus: "official_publication_metadata_confirmed",
    ingestionStatus: "official_source_link_only",
    requested_article: requestedArticle
  };
}

export function buildKnownAngolanLegalAnswer(source) {
  const articleMessage = source.requested_article
    ? "\n\n**Artigo solicitado:** " + source.requested_article + ". O texto integral do artigo deve ser aberto no Diário da República; não apresento uma transcrição que ainda não foi indexada no corpus."
    : "";
  return [
    "## 1. Diploma identificado",
    "**Lei n.º 12/26, de 29 de Dezembro** — aprova o Código do Imposto sobre os Rendimentos das Pessoas Singulares (IRPS), na República de Angola.",
    "",
    "- **Publicação:** Diário da República, I Série, n.º 246, de 29 de Dezembro de 2026.",
    "- **Entrada em vigor:** 1 de Janeiro de 2027.",
    "- **Fonte oficial:** Diário da República Online.",
    "",
    "**Texto oficial:** [Ler a edição no Diário da República](" + source.source_url + ") · [Abrir o PDF integral](" + source.document_url + ")",
    "",
    "A Lei n.º 12/26 revoga, nos termos nela previstos, o anterior Código do Imposto sobre os Rendimentos do Trabalho (IRT) e outras disposições relativas à tributação dos rendimentos das pessoas singulares.",
    articleMessage,
    "",
    "_Nota: esta resposta identifica o diploma e os seus dados de publicação. Para análise de taxas, categorias ou artigos específicos, deve ser consultado o texto integral oficial._"
  ].join("\n");
}
