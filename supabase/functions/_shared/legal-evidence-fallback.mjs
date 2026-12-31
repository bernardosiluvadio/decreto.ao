function cleanCell(value, max = 360) {
  return String(value ?? "")
    .replace(/\\|/g, "\\\\|")
    .replace(/[\\r\\n]+/g, " ")
    .trim()
    .slice(0, max);
}

/**
 * Builds a strictly evidence-bound answer when every configured AI provider
 * is unavailable. It never upgrades unverified corpus records to confirmed law.
 */
export function buildEvidenceOnlyAnswer(sources = []) {
  const usable = (Array.isArray(sources) ? sources : [])
    .filter((source) => typeof source?.text === "string" && source.text.trim());
  if (!usable.length) return "";

  const first = usable[0];
  const diplomas = [...new Set(usable.map((source) => cleanCell(source.diploma, 180)).filter(Boolean))];
  const rows = usable.slice(0, 8).map((source) => {
    const heading = cleanCell(source.heading || source.provision, 120) || "Disposição recuperada";
    const excerpt = cleanCell(source.text.replace(/^#+\\s*/gm, "").replace(/\\s+/g, " "), 360);
    const reference = cleanCell(source.reference, 12);
    const url = typeof source.url === "string" && source.url.startsWith("https://") ? source.url : "";
    const sourceLink = url ? "[" + cleanCell(source.official_source || source.title || "Fonte documental", 90) + "](" + url + ")" : cleanCell(source.official_source || "Fonte não indicada", 90);
    return "| " + heading + " | " + cleanCell(source.title || first.title, 120) + " | " + cleanCell(source.diploma, 180) + " | " + excerpt + " | " + reference + " · " + sourceLink + " |";
  });

  return [
    "## 1. Resposta directa e enquadramento",
    "",
    "**Diploma identificado no corpus:** " + (diplomas[0] || cleanCell(first.title, 180) || "Diploma não identificado") + ".",
    "",
    "A pesquisa documental recuperou disposições associadas a este diploma. Esta resposta é uma síntese de evidências do corpus, apresentada porque os fornecedores de IA não conseguiram concluir a síntese nesta tentativa.",
    "",
    "**Limite de validação:** os registos recuperados estão assinalados como não verificados. Por isso, esta resposta não certifica a vigência, a versão consolidada ou a inexistência de alterações posteriores. A confirmação deve ser feita na publicação oficial.",
    "",
    "## 2. Diplomas aplicáveis e relação entre eles",
    "",
    "| Diploma | Estado no corpus | Fonte documental |",
    "|---|---|---|",
    ...diplomas.map((diploma) => "| " + diploma + " | Não verificado | Referências documentais recuperadas abaixo |"),
    "",
    "## 3. Artigos e epígrafes recuperados",
    "",
    "| Artigo | Diploma | Excerto documental | Referência e fonte |",
    "|---|---|---|---|",
    ...usable.slice(0, 8).map((source) => {
      const excerpt = cleanCell(source.text.replace(/^#+\\s*/gm, "").replace(/\\s+/g, " "), 360);
      const url = typeof source.url === "string" && source.url.startsWith("https://") ? source.url : "";
      const sourceLink = url ? "[" + cleanCell(source.official_source || source.title || "Fonte documental", 90) + "](" + url + ")" : cleanCell(source.official_source || "Fonte não indicada", 90);
      return "| " + cleanCell(source.heading || source.provision, 120) + " | " + cleanCell(source.diploma, 180) + " | " + excerpt + " | " + cleanCell(source.reference, 12) + " · " + sourceLink + " |";
    }),
    "",
    "## 4. Conclusão e limitações",
    "",
    "A identificação do diploma é suportada pelos registos recuperados, mas a validação jurídica formal permanece pendente. Não foram acrescentados artigos, datas ou efeitos jurídicos que não constem dos excertos disponíveis.",
    "",
    "## 5. Fontes",
    "",
    ...usable.slice(0, 8).map((source) => "- " + cleanCell(source.reference, 12) + " " + cleanCell(source.title || source.diploma, 180) + (source.url ? " — " + source.url : ""))
  ].join("\\n");
}
