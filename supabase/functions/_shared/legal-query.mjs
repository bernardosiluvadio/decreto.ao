const PORTUGUESE_QUERY_NOISE = new Set([
  "a","as","o","os","um","uma","uns","umas","de","da","do","das","dos",
  "em","no","na","nos","nas","ao","aos","à","às","por","para","com","sem",
  "e","ou","que","qual","quais","como","quando","onde","porque","sobre","sao",
  "angola","angolano","angolana","angolanos","angolanas",
  "norma","normas","normativo","normativos","legislacao","lei","leis",
  "diploma","diplomas","regime","regras","regra","regula","regulam",
  "regulamenta","regulamentam","rege","regem","estabelece","estabelecem",
  "preve","preveem","existe","existem","actualmente","atualmente",
  "vigente","vigentes","n"
]);

export function normalizeLegalSearchQuery(value) {
  if (typeof value !== "string") return "";
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-PT")
    .replace(/\bn\s*(?:\.º|º|°)/gu, " ")
    .replace(/[^\p{L}\p{N}./-]+/gu, " ")
    .trim();

  const terms = normalized
    .split(/\s+/)
    .filter((term) => term.length > 1 && !PORTUGUESE_QUERY_NOISE.has(term));

  return terms.join(" ").slice(0, 180);
}

const LEGAL_QUERY_EXPANSIONS = [
  { match: ["registo criminal", "certificado registo criminal"], queries: ["certificado registo criminal", "identificacao criminal", "cadastro criminal"] },
  { match: ["relacoes laborais", "legislacao laboral"], queries: ["contrato trabalho", "direito trabalho", "legislacao laboral"] },
  { match: ["registo nascimento", "assento nascimento"], queries: ["registo nascimento", "assento nascimento"] },
  { match: ["acidente trabalho", "doenca profissional"], queries: ["acidente trabalho", "doenca profissional", "seguranca higiene trabalho"] }
];

export function buildLegalSearchQueries(value) {
  const base = normalizeLegalSearchQuery(value);
  if (!base) return [];
  const normalizedInput = value
    .normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .toLocaleLowerCase("pt-PT")
    .replace(/[^\\p{L}\\p{N}]+/gu, " ")
    .trim();
  const variants = [base];
  for (const expansion of LEGAL_QUERY_EXPANSIONS) {
    if (expansion.match.some((phrase) => normalizedInput.includes(phrase))) {
      variants.push(...expansion.queries);
    }
  }
  return [...new Set(variants.map(normalizeLegalSearchQuery).filter(Boolean))].slice(0, 5);
}
