import test from "node:test";
import assert from "node:assert/strict";
import {
  OFFICIAL_LEGAL_SEARCH_DOMAINS,
  buildOfficialLegalWebSearchTool,
  buildOfficialLegalWebFetchTool,
  extractOfficialLegalWebSources,
  extractLegalWebAnswer,
} from "../supabase/functions/_shared/legal-web-search.mjs";

test("web search is not restricted to a fixed allowlist of domains", () => {
  const tool = buildOfficialLegalWebSearchTool();
  assert.equal(tool.type, "web_search_20250305");
  assert.equal(tool.max_uses, 5);
  assert.equal(Object.hasOwn(tool, "allowed_domains"), false);
});

test("document fetching is bounded and includes citations", () => {
  const tool = buildOfficialLegalWebFetchTool();
  assert.equal(tool.type, "web_fetch_20250910");
  assert.equal(tool.max_uses, 2);
  assert.deepEqual(tool.citations, { enabled: true });
  assert.equal(tool.max_content_tokens, 30000);
});

test("extracts official-domain citations and marks them as not legally validated", () => {
  const sources = extractOfficialLegalWebSources([
    {
      type: "text",
      text: "A lei foi localizada.",
      citations: [
        {
          url: "https://diariodarepublica.gov.ao/dr/i-serie/2026/245/download",
          title: "Diário da República",
          cited_text: "Publicação oficial do diploma.",
        },
        {
          url: "https://example.com/lei.pdf",
          title: "Fonte não autorizada",
          cited_text: "Não deve entrar no resultado.",
        },
      ],
    },
    {
      type: "web_search_tool_result",
      content: [
        {
          url: "https://bi-digital.parlamento.ao/handle/123456789/15",
          title: "Colecção de leis",
          cited_text: "Diplomas aprovados pela Assembleia Nacional.",
        },
      ],
    },
  ]);

  assert.equal(sources.length, 2);
  assert.equal(sources[0].validationStatus, "not_validated");
  assert.equal(sources[1].sourceAuthority, "parliamentary_repository");
  const oaa = extractOfficialLegalWebSources([{ type: "text", citations: [{ url: "https://oaa.ao/legislacao", title: "Base de Dados da Legislação Angolana" }] }]);
  assert.equal(oaa[0].sourceAuthority, "professional_secondary_index");
  assert.equal(oaa[0].validationStatus, "not_validated");
  assert.ok(sources.every((source) => source.url.startsWith("https://")));
});

test("deduplicates sources and ignores malformed or non-HTTPS URLs", () => {
  const sources = extractOfficialLegalWebSources([
    { type: "text", citations: [
      { url: "https://gov.ao/documento", title: "Fonte A" },
      { url: "https://gov.ao/documento", title: "Fonte A duplicada" },
      { url: "http://gov.ao/inseguro", title: "HTTP" },
      { url: "not-a-url", title: "Inválido" },
    ] },
  ]);
  assert.equal(sources.length, 1);
  assert.equal(sources[0].title, "Fonte A");
});

test("extracts only assistant text blocks from the web-search response", () => {
  const answer = extractLegalWebAnswer([
    { type: "server_tool_use", name: "web_search" },
    { type: "text", text: "Primeira parte." },
    { type: "web_search_tool_result", content: [] },
    { type: "text", text: "Segunda parte." },
  ]);
  assert.equal(answer, "Primeira parte.\nSegunda parte.");
});

test("external sources satisfy the workspace source-card contract", () => {
  const [source] = extractOfficialLegalWebSources([
    { type: "text", citations: [{
      url: "https://diariodarepublica.gov.ao/dr/i-serie/2026/245/download",
      title: "Decreto Presidencial n.º 10/26",
      cited_text: "Excerto documental localizado.",
    }] },
  ]);
  for (const field of ["reference", "diploma", "title", "legal_status", "publication_date", "effective_from", "effective_until", "provision", "heading", "text", "official_source", "url"]) {
    assert.ok(Object.hasOwn(source, field), `missing workspace source field: ${field}`);
  }
  assert.equal(source.legal_status, "por confirmar");
  assert.equal(source.validationStatus, "not_validated");
  assert.equal(source.text, "Excerto documental localizado.");
});

test("extracts a source returned as a standalone web search result block", () => {
  const sources = extractOfficialLegalWebSources([
    { type: "web_search_result", url: "https://example.org/law", title: "Legal reference" },
  ]);
  assert.equal(sources.length, 1);
  assert.equal(sources[0].url, "https://example.org/law");
});

test("marks III Série references as web-only and excluded from ingestion", () => {
  const [source] = extractOfficialLegalWebSources([
    { type: "text", citations: [{
      url: "https://diariodarepublica.gov.ao/dr/iii-serie/2026/10",
      title: "Diário da República — III Série",
    }] },
  ]);
  assert.equal(source.ingestionStatus, "excluded_from_ingestion");
  assert.equal(source.sourceAuthority, "imprensa_nacional_iii_serie_web_only");
});
