import test from "node:test";
import assert from "node:assert/strict";
import { parseIrpsArticlesFromHtml, selectIrpsArticles } from "../supabase/functions/_shared/irps-article-retrieval.mjs";

function fixtureHtml() {
  const lawArticles = Array.from({ length: 7 }, (_, index) =>
    "<h6>Artigo " + (index + 1) + ".º</h6><h6>Diploma " + (index + 1) + "</h6><p>Texto da lei de aprovação número " + (index + 1) + " suficientemente extenso.</p>"
  ).join("");
  const codeArticles = Array.from({ length: 65 }, (_, index) =>
    "<h6>Artigo " + (index + 1) + ".º</h6><h6>" + (index === 21 ? "Rendimento colectável" : "Epígrafe " + (index + 1)) + "</h6><p>Texto integral do artigo " + (index + 1) + " sobre o Código do Imposto sobre os Rendimentos das Pessoas Singulares.</p>"
  ).join("");
  return "<html><body><h1>Lei n.º 12/26</h1><h2>Código do Imposto sobre os Rendimentos das Pessoas Singulares</h2>" +
    lawArticles + "<h2>CAPÍTULO I</h2>" + codeArticles + "<h2>ANEXO I</h2><p>Tabela Geral IRPS</p></body></html>";
}

test("extracts the complete 65-article code sequence, not the seven articles of the approval law", () => {
  const articles = parseIrpsArticlesFromHtml(fixtureHtml());
  assert.equal(articles.length, 65);
  assert.equal(articles[0].provision_number, "1");
  assert.equal(articles[0].heading, "Objecto".replace("Objecto", "Epígrafe 1"));
  assert.equal(articles[21].provision_number, "22");
  assert.match(articles[21].heading, /Rendimento colectável/);
  assert.doesNotMatch(articles[64].body, /Tabela Geral IRPS/);
});

test("returns the requested article number exactly", () => {
  const articles = parseIrpsArticlesFromHtml(fixtureHtml());
  const selected = selectIrpsArticles(articles, "Lei n.º 12/26, artigo 22");
  assert.equal(selected.length, 1);
  assert.equal(selected[0].provision_number, "22");
  assert.match(selected[0].body, /artigo 22/);
});

test("finds articles by subject when no article number is supplied", () => {
  const articles = parseIrpsArticlesFromHtml(fixtureHtml());
  const selected = selectIrpsArticles(articles, "IRPS rendimento colectável", 5);
  assert.ok(selected.some((article) => article.provision_number === "22"));
});
