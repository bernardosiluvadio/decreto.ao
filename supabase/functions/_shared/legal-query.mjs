const PORTUGUESE_QUERY_NOISE = new Set([
  "a","as","o","os","um","uma","uns","umas","de","da","do","das","dos",
  "em","no","na","nos","nas","ao","aos","por","para","com","sem",
  "e","ou","que","qual","quais","como","quando","onde","porque","sobre","sao",
  "angola","angolano","angolana","angolanos","angolanas",
  "norma","normas","normativo","normativos","legislacao","lei","leis",
  "diploma","diplomas","regime","regras","regra","regula","regulam",
  "regulamenta","regulamentam","rege","regem","estabelece","estabelecem",
  "preve","preveem","existe","existem","actualmente","atualmente",
  "vigente","vigentes","funciona","funcionar","funcionamento","aplica","aplicam","aplicavel","n"
]);

function foldPortuguese(value) {
  return value.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-PT")
    .replace(/[^\p{L}\p{N}./-]+/gu, " ")
    .trim();
}

export function normalizeLegalSearchQuery(value) {
  if (typeof value !== "string") return "";
  const normalized = foldPortuguese(value)
    .replace(/\bn\s*(?:\.º|º|°)/gu, " ")
    .replace(/[^\p{L}\p{N}./-]+/gu, " ")
    .trim();
  return normalized.split(/\s+/)
    .filter((term) => term.length > 1 && !PORTUGUESE_QUERY_NOISE.has(term))
    .join(" ")
    .slice(0, 180);
}

const LEGAL_QUERY_EXPANSIONS = [
  { match: ["irps", "12/26", "codigo imposto rendimentos pessoas singulares", "imposto rendimentos pessoas singulares"], queries: ["IRPS", "Lei 12/26", "codigo imposto rendimentos pessoas singulares", "imposto rendimentos pessoas singulares"] },
  { match: ["registo criminal", "certificado registo criminal", "cadastro criminal"], queries: ["certificado registo criminal", "identificacao criminal", "antecedentes criminais", "cancelamento registo criminal"] },
  { match: ["identificacao civil", "bilhete identidade", "bilhete de identidade"], queries: ["bilhete identidade", "identificacao civil", "identificacao criminal"] },
  {
    match: [
      "relacoes juridico-laborais", "relacoes juridico laborais",
      "relacao juridico-laboral", "relacao juridico laboral"
    ],
    queries: ["lei geral trabalho", "contrato trabalho", "direito trabalho", "direito laboral"]
  },
  { match: ["relacoes laborais", "legislacao laboral", "direitos trabalhadores", "contrato trabalho", "despedimento", "salario", "ferias trabalhador"], queries: ["contrato trabalho", "direito trabalho", "direito laboral", "despedimento trabalhador"] },
  { match: ["registo nascimento", "assento nascimento", "registo civil", "casamento", "obito"], queries: ["registo nascimento", "assento nascimento", "declaracao nascimento"] },
  { match: ["acidente trabalho", "doenca profissional", "seguranca social", "protecao social"], queries: ["acidente trabalho", "doenca profissional", "seguranca social", "protecao social"] },
  { match: ["sociedades comerciais", "direito comercial", "empresas", "sociedade anonima", "sociedade por quotas"], queries: ["sociedades comerciais", "codigo comercial", "sociedade por quotas", "sociedade anonima"] },
  { match: ["impostos", "direito fiscal", "materia tributaria", "codigo geral tributario", "iva", "imposto rendimento"], queries: ["codigo geral tributario", "imposto valor acrescentado", "imposto rendimento", "beneficios fiscais"] },
  { match: ["contrato administrativo", "procedimento administrativo", "contencioso administrativo", "acto administrativo"], queries: ["procedimento administrativo", "contencioso administrativo", "acto administrativo", "contrato administrativo"] },
  { match: ["contratacao publica", "contratos publicos", "concurso publico", "empreitada obras publicas"], queries: ["contratacao publica", "contratos publicos", "concurso publico", "empreitada obras publicas"] },
  { match: ["propriedade", "direito imobiliario", "registo predial", "terras", "concessao de terras"], queries: ["registo predial", "propriedade imobiliaria", "concessao terras", "direito fundiario"] },
  { match: ["direito familia", "poder paternal", "responsabilidades parentais", "pensao alimentos", "sucessoes"], queries: ["direito familia", "responsabilidades parentais", "pensao alimentos", "direito sucessorio"] },
  { match: ["migracao", "estrangeiros", "visto", "residencia estrangeiro", "asilo"], queries: ["regime migratorio", "vistos entrada", "autorizacao residencia", "estatuto estrangeiros"] },
  { match: ["ambiente", "impacto ambiental", "residuos", "conservacao natureza"], queries: ["legislacao ambiental", "impacto ambiental", "gestao residuos", "conservacao natureza"] },
  { match: ["energia", "electricidade", "eletricidade", "petroleo", "gas natural", "recursos minerais"], queries: ["sector electrico", "energia electrica", "actividade petrolifera", "recursos minerais"] },
  { match: ["telecomunicacoes", "comunicacoes electronicas", "comunicacoes eletronicas", "espectro radioelectrico"], queries: ["telecomunicacoes", "comunicacoes electronicas", "espectro radioelectrico", "servicos postais"] },
  { match: ["banca", "instituicoes financeiras", "credito bancario", "sistema financeiro", "valores mobiliarios"], queries: ["instituicoes financeiras", "sistema financeiro", "credito bancario", "valores mobiliarios"] },
  { match: ["seguros", "actividade seguradora", "fundos de pensoes"], queries: ["actividade seguradora", "contrato seguro", "fundos de pensoes", "supervisao seguros"] },
  { match: ["constituicao", "direitos fundamentais", "liberdades fundamentais", "organizacao do estado"], queries: ["constituicao republica angola", "direitos fundamentais", "organizacao estado", "garantias constitucionais"] },
  { match: ["processo penal", "codigo penal", "crime", "crimes", "medida de coaccao"], queries: ["codigo penal", "processo penal", "responsabilidade criminal", "medidas coaccao"] },
  { match: ["protecao menores", "proteccao menores", "protecao crianca", "proteccao crianca", "protecao criancas", "proteccao criancas", "direitos crianca", "direitos menores", "julgado menores", "medidas tutelares"], queries: ["protecao crianca", "protecao menores", "direitos crianca", "julgado menores", "medidas tutelares"] }
];

export function buildLegalSearchQueries(value) {
  if (typeof value !== "string") return [];
  const base = normalizeLegalSearchQuery(value);
  if (!base) return [];
  const normalizedInput = base;
  const variants = [base];
  for (const expansion of LEGAL_QUERY_EXPANSIONS) {
    if (expansion.match.some((phrase) => normalizedInput.includes(phrase))) {
      variants.push(...expansion.queries);
    }
  }
  return [...new Set(variants.map(normalizeLegalSearchQuery).filter(Boolean))].slice(0, 5);
}
