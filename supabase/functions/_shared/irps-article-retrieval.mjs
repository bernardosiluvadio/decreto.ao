const IRPS_HTML_URL = "https://www.angolex.com/paginas/leis/codigo-imposto-rendimentos-pessoas-singulares-irps-12a-26a.html";
const OFFICIAL_READER_URL = "https://diariodarepublica.gov.ao/dr/i-serie/2026/246/ler";
const OFFICIAL_PDF_URL = "https://diariodarepublica.gov.ao/dr/i-serie/2026/246/pdf";

let cachedArticles = null;
let cachedAt = 0;
const ARTICLE_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

function decodeHtml(value) {
  return String(value ?? "")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

function htmlToLines(html) {
  return decodeHtml(String(html ?? "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6]|tr|section|article|table|ul|ol|blockquote)>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/[\t\u00a0 ]+/g, " ")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^Início da Página$/i.test(line) && !/^\+\s*$/.test(line));
}

function articleHeading(line) {
  const match = String(line ?? "").match(/^Artigo\s+(\d{1,2})(?:\s*[.º°o]+)?$/i);
  return match ? Number(match[1]) : null;
}

function findCodeArticleSequence(lines) {
  const headings = [];
  for (let index = 0; index < lines.length; index += 1) {
    const number = articleHeading(lines[index]);
    if (number !== null) headings.push({ number, index });
  }

  let best = null;
  for (let start = 0; start < headings.length; start += 1) {
    if (headings[start].number !== 1) continue;
    const sequence = [];
    let expected = 1;
    for (let cursor = start; cursor < headings.length && expected <= 65; cursor += 1) {
      if (headings[cursor].number !== expected) break;
      sequence.push(headings[cursor]);
      expected += 1;
    }
    if (sequence.length === 65) {
      best = sequence;
      break;
    }
    if (!best || sequence.length > best.length) best = sequence;
  }
  if (!best || best.length !== 65 || best.some((item, index) => item.number !== index + 1)) {
    throw new Error("A transcrição consultada não contém uma sequência completa e contínua dos 65 artigos do Código do IRPS.");
  }
  return best;
}

function cleanArticleBody(lines) {
  let skipChapterTitle = false;
  return lines
    .filter((line) => {
      if (/^CAPÍTULO\s+[IVXLCDM]+$/i.test(line)) { skipChapterTitle = true; return false; }
      if (skipChapterTitle) { skipChapterTitle = false; return false; }
      return !/^Início da Página$/i.test(line) && !/^\d{4,5}$/.test(line);
    })
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseIrpsArticlesFromHtml(html) {
  const lines = htmlToLines(html);
  const joined = lines.join("\n");
  if (!/Lei n\.?º?\s*12\/26/i.test(joined) || !/Código do Imposto sobre os Rendimentos das Pessoas Singulares/i.test(joined)) {
    throw new Error("A página consultada não corresponde à transcrição da Lei n.º 12/26.");
  }

  const sequence = findCodeArticleSequence(lines);
  const articles = sequence.map((heading, index) => {
    const next = sequence[index + 1];
    const annexIndex = next ? -1 : lines.findIndex((line, lineIndex) => lineIndex > heading.index && /^ANEXO I$/i.test(line));
    const sectionEnd = next ? next.index : annexIndex >= 0 ? annexIndex : lines.length;
    const section = lines.slice(heading.index + 1, sectionEnd);
    const title = section[0] ?? "";
    const body = cleanArticleBody(section.slice(title ? 1 : 0));
    if (!body || body.length < 20) {
      throw new Error("O artigo " + heading.number + " não contém texto suficiente na transcrição consultada.");
    }
    return {
      reference: "[" + (index + 1) + "]",
      act_type: "Lei",
      act_number: "12/26",
      act_year: 2026,
      jurisdiction: "AO",
      diploma: "Lei n.º 12/26, de 29 de Dezembro",
      title: "Código do Imposto sobre os Rendimentos das Pessoas Singulares (IRPS)",
      legal_status: "in_force",
      published_on: "2026-12-29",
      effective_from: "2027-01-01",
      provision: "Artigo " + heading.number + ".º",
      provision_type: "article",
      provision_number: String(heading.number),
      heading: title || "Artigo " + heading.number + " do Código do IRPS",
      body,
      source_title: "Diário da República — I Série n.º 246/2026",
      source_url: OFFICIAL_READER_URL,
      document_url: OFFICIAL_PDF_URL,
      official_source: "Diário da República Online — Jornal Oficial da República de Angola",
      official_publication: "Lei n.º 12/26, de 29 de Dezembro de 2026, pp. 10296–10329",
      transcription_source: "AngoLEX — transcrição secundária",
      url: OFFICIAL_READER_URL,
      sourceAuthority: "official_gazette_metadata_secondary_text_transcription",
      validationStatus: "official_publication_confirmed_text_transcription_not_independently_verified",
      ingestionStatus: "live_article_retrieval_secondary_transcription",
      text: body
    };
  });
  return articles;
}

function fold(value) {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-PT");
}

const QUERY_NOISE = new Set([
  "a","as","o","os","um","uma","de","da","do","das","dos","em","no","na","nos","nas",
  "ao","aos","por","para","com","sem","e","ou","que","qual","quais","como","quando",
  "onde","porque","sobre","lei","n","numero","artigo","art","codigo","imposto","irps",
  "singulares","angola","angolano","angolana"
]);

export function selectIrpsArticles(articles, query, limit = 5) {
  const value = fold(query);
  const requested = value.match(/\b(?:artigo|art)\s*(\d{1,2})\b/);
  if (requested) {
    const exact = articles.find((article) => article.provision_number === requested[1]);
    return exact ? [exact] : [];
  }

  const terms = [...new Set(value.split(/[^\p{L}\p{N}]+/u).filter((term) => term.length > 2 && !QUERY_NOISE.has(term)))];
  if (!terms.length) return articles.slice(0, Math.min(limit, articles.length));

  return articles.map((article) => {
    const heading = fold(article.heading);
    const body = fold(article.body);
    const score = terms.reduce((total, term) => total + (heading.includes(term) ? 4 : 0) + (body.includes(term) ? 1 : 0), 0);
    return { article, score };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || Number(a.article.provision_number) - Number(b.article.provision_number))
    .slice(0, limit)
    .map((item) => item.article);
}

export async function fetchIrpsArticleSources(query, timeoutMs = 6500) {
  let articles = cachedArticles;
  if (!articles || Date.now() - cachedAt > ARTICLE_CACHE_TTL_MS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(IRPS_HTML_URL, {
        headers: { "Accept": "text/html,application/xhtml+xml", "User-Agent": "DECRETO.AO-Legal-Research/1.0" },
        signal: controller.signal
      });
      if (!response.ok) throw new Error("A fonte de transcrição respondeu com HTTP " + response.status + ".");
      const html = await response.text();
      if (html.length < 30000 || html.length > 8_000_000) throw new Error("A transcrição da Lei n.º 12/26 está incompleta ou excede o limite de segurança.");
      articles = parseIrpsArticlesFromHtml(html);
      cachedArticles = articles;
      cachedAt = Date.now();
    } finally {
      clearTimeout(timeout);
    }
  }

  const selected = selectIrpsArticles(articles, query, 5);
  if (!selected.length) throw new Error("Não foi possível localizar o artigo ou os artigos solicitados.");
  return selected;
}

export function buildIrpsArticleAnswer(articles, query) {
  const requested = fold(query).match(/\b(?:artigo|art)\s*(\d{1,2})\b/);
  const sections = [
    "## 1. Diploma identificado",
    "**Lei n.º 12/26, de 29 de Dezembro** — Código do Imposto sobre os Rendimentos das Pessoas Singulares (IRPS).",
    "",
    "- **Publicação:** Diário da República, I Série, n.º 246, páginas 10296–10329.",
    "- **Entrada em vigor:** 1 de Janeiro de 2027.",
    "- **Artigos recuperados:** " + articles.map((item) => item.provision_number).join(", ") + ".",
    "",
    "## 2. Texto dos artigos"
  ];
  for (const article of articles) {
    sections.push(
      "",
      "### Artigo " + article.provision_number + ".º — " + article.heading,
      "",
      article.body
    );
  }
  sections.push(
    "",
    "## 3. Fonte e validação",
    "",
    "[Consultar a edição oficial no Diário da República](" + OFFICIAL_READER_URL + ") · [Abrir o PDF oficial](" + OFFICIAL_PDF_URL + ")",
    "",
    "_Nota de integridade: a publicação, a identificação do diploma e a numeração dos 65 artigos são confirmadas pela edição oficial. O texto foi recuperado da transcrição secundária da AngoLEX para disponibilização imediata; ainda deve ser confrontado integralmente com o PDF oficial antes de ser marcado como transcrição jurídica verificada no corpus._"
  );
  return sections.join("\n");
}
