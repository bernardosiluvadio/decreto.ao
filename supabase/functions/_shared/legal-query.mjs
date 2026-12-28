const PORTUGUESE_QUERY_NOISE = new Set([
  "a","as","o","os","um","uma","uns","umas","de","da","do","das","dos",
  "em","no","na","nos","nas","ao","aos","à","às","por","para","com","sem",
  "e","ou","que","qual","quais","como","quando","onde","porque","sobre","sao",
  "angola","angolano","angolana","angolanos","angolanas",
  "norma","normas","normativo","normativos","legislacao","lei","leis",
  "diploma","diplomas","regime","regras","regra","regula","regulam",
  "regulamenta","regulamentam","rege","regem","estabelece","estabelecem",
  "prevê","preve","preveem","existe","existem","actualmente","atualmente",
  "vigente","vigentes","n"
]);

export function normalizeLegalSearchQuery(value) {
  if (typeof value !== "string") return "";
  const normalized = value
    .normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .toLocaleLowerCase("pt-PT")
    .replace(/\\bn\\s*(?:\\.º|º|°)\\b/gu, " ")
    .replace(/[^\\p{L}\\p{N}./-]+/gu, " ")
    .trim();

  const terms = normalized
    .split(/\\s+/)
    .filter((term) => term.length > 1 && !PORTUGUESE_QUERY_NOISE.has(term));

  return terms.join(" ").slice(0, 180);
}
