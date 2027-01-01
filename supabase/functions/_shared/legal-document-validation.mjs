const VALIDATION_STATUS = Object.freeze({
  VALIDATED: "VALIDADO_AUTOMATICAMENTE",
  INCONCLUSIVE: "INCONCLUSIVO",
  REJECTED: "REJEITADO",
});

const ALLOWED_ACCESS_POLICIES = new Set([
  "open_public",
  "open_public_partial",
  "contract_active",
]);

const ACT_REFERENCE_PATTERN = /\\b(Lei|Decreto\\s+Presidencial|Decreto\\s+Executivo|Decreto\\s+Legislativo\\s+Presidencial|Decreto-Lei|Resolução|Rectificação|Retificação|Despacho|Aviso)\\s+(?:n\\.?\\s*[ºo°]\\s*)?([0-9]{1,4})\\s*\\/\\s*([0-9]{2,4})\\b/giu;

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function field(value, camelCase, snakeCase) {
  return value?.[camelCase] ?? value?.[snakeCase];
}

function parseIsoDate(value) {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function normalizeActType(value) {
  return clean(value).normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/\\s+/g, " ");
}

function normalizeYear(value) {
  const year = Number(value);
  if (!Number.isInteger(year)) return null;
  if (year >= 0 && year <= 99) return year >= 50 ? 1900 + year : 2000 + year;
  return year;
}

function normalizeHost(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return url.hostname.toLowerCase().replace(/\\.$/, "");
  } catch {
    return null;
  }
}

function hostBelongsToRegistry(url, registry) {
  const candidateHost = normalizeHost(url);
  if (!candidateHost) return false;
  const canonicalUrl = field(registry, "canonicalUrl", "canonical_url");
  const alternateUrls = field(registry, "alternateUrls", "alternate_urls");
  const registeredUrls = [canonicalUrl, ...(Array.isArray(alternateUrls) ? alternateUrls : [])];
  const registeredHosts = registeredUrls.map(normalizeHost).filter(Boolean);
  return registeredHosts.some((host) => candidateHost === host || candidateHost.endsWith(`.${host}`));
}

async function sha256Hex(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new TextEncoder().encode(String(bytes ?? ""));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function extractActReferences(text) {
  const references = [];
  for (const match of text.matchAll(ACT_REFERENCE_PATTERN)) {
    const year = normalizeYear(match[3]);
    const reference = {
      actType: match[1].replace(/\\s+/g, " "),
      actNumber: match[2],
      actYear: year,
      label: `${match[1]} n.º ${match[2]}/${match[3]}`,
    };
    if (!references.some((item) => item.label.toLowerCase() === reference.label.toLowerCase())) references.push(reference);
  }
  return references;
}

function analyseLegalSignals(text) {
  const normalized = text.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
  const references = extractActReferences(text);
  const relations = [];
  const relationRules = [
    { type: "amended_by", pattern: /\\b(alter\\w*|modifica\\w*|nova redaccao|nova redacao)\\b/ },
    { type: "repealed_by", pattern: /\\b(revog\\w*|fica(m)?\\s+revogado(s|a|as)?)\\b/ },
    { type: "rectifies", pattern: /\\b(rectifica|rectificacao|retifica|retificacao)\\b/ },
    { type: "regulates", pattern: /\\b(regulamenta|regulamento)\\b/ },
    { type: "consolidates", pattern: /\\b(republica|republicacao|texto consolidado)\\b/ },
  ];
  for (const rule of relationRules) {
    if (rule.pattern.test(normalized)) {
      relations.push({ relationType: rule.type, candidateActs: references });
    }
  }
  return {
    referencedActs: references,
    candidateRelations: relations,
    hasTransitionalProvisions: /disposicoes?\\s+transitorias|normas?\\s+transitorias|regime\\s+transitorio/i.test(normalized),
    hasEntryIntoForceClause: /entra\\s+em\\s+vigor|entrada\\s+em\\s+vigor|produz\\s+efeitos/i.test(normalized),
    hasRepealClause: /\\brevog\\w*\\b|fica(m)?\\s+revogado/i.test(normalized),
  };
}

/**
 * Runs deterministic, non-destructive checks on a candidate Angolan legal document.
 * The source registry must be loaded by a trusted server-side caller, not supplied
 * by an untrusted browser. This function never writes to Supabase or approves legal force.
 */
export async function validateLegalDocument({
  document = {},
  sourceRegistry = {},
  existingDocuments = [],
} = {}) {
  const checks = [];
  const blockers = [];
  const warnings = [];
  const addCheck = (code, passed, detail, severity = "blocking") => {
    checks.push({ code, passed, detail, severity });
    if (!passed && severity === "blocking") blockers.push(code);
    if (!passed && severity === "warning") warnings.push(code);
  };

  const title = clean(field(document, "officialTitle", "official_title"));
  const actType = clean(field(document, "actType", "act_type"));
  const actNumber = clean(field(document, "actNumber", "act_number"));
  const actYear = Number(field(document, "actYear", "act_year"));
  const publishedOn = clean(field(document, "publishedOn", "published_on") ?? field(document, "publicationDate", "publication_date"));
  const effectiveFromValue = clean(field(document, "effectiveFrom", "effective_from"));
  const effectiveUntilValue = clean(field(document, "effectiveUntil", "effective_until"));
  const sourceUrl = clean(field(document, "sourceUrl", "source_url"));
  const documentUrl = clean(field(document, "documentUrl", "document_url"));
  const extractedText = clean(field(document, "extractedText", "extracted_text") ?? field(document, "fullText", "full_text"));
  const series = clean(field(document, "publicationSeries", "publication_series")).toUpperCase();

  addCheck("metadata_act_type", Boolean(actType), "Tipo de diploma identificado.", "warning");
  addCheck("metadata_act_number", Boolean(actNumber), "Número do diploma identificado.", "warning");
  addCheck("metadata_act_year", Number.isInteger(actYear) && actYear >= 1800 && actYear <= 2200, "Ano do diploma dentro do intervalo suportado.", "warning");
  addCheck("metadata_title", title.length >= 5, "Título oficial identificado.", "warning");
  addCheck("metadata_publication_date", Boolean(parseIsoDate(publishedOn)), "Data de publicação válida no formato AAAA-MM-DD.", "warning");
  addCheck("document_text", extractedText.length >= 80, "Texto extraído suficiente para análise documental básica.", "warning");

  const isOfficial = field(sourceRegistry, "isOfficial", "is_official");
  const isListed = field(sourceRegistry, "isListed", "is_listed");
  const discoveryEnabled = field(sourceRegistry, "discoveryEnabled", "discovery_enabled");
  const ingestionEnabled = field(sourceRegistry, "ingestionEnabled", "ingestion_enabled");
  const accessPolicy = field(sourceRegistry, "accessPolicy", "access_policy");
  const registryAllowed = isOfficial === true && isListed === true && discoveryEnabled === true
    && ingestionEnabled === true && ALLOWED_ACCESS_POLICIES.has(accessPolicy);
  const registryRejected = isOfficial === false || isListed === false || ingestionEnabled === false
    || (accessPolicy && !ALLOWED_ACCESS_POLICIES.has(accessPolicy));
  addCheck("source_registry_authorized", registryAllowed, "A fonte está registada como oficial e autoriza ingestão pública.", registryRejected ? "blocking" : "warning");

  const registeredHostCount = [field(sourceRegistry, "canonicalUrl", "canonical_url"), ...(field(sourceRegistry, "alternateUrls", "alternate_urls") ?? [])]
    .map(normalizeHost).filter(Boolean).length;
  const sourceHostAllowed = Boolean(sourceUrl) && hostBelongsToRegistry(sourceUrl, sourceRegistry);
  addCheck("source_url_registered_host", sourceHostAllowed, "O endereço de origem pertence ao domínio registado.", sourceUrl && registeredHostCount ? "blocking" : "warning");
  const documentHostAllowed = Boolean(documentUrl) && hostBelongsToRegistry(documentUrl, sourceRegistry);
  addCheck("document_url_registered_host", documentHostAllowed, "O documento original está alojado num domínio registado.", documentUrl && registeredHostCount ? "blocking" : "warning");

  if (series && !["I", "II", "III"].includes(series)) {
    addCheck("publication_series_valid", false, "Série de publicação desconhecida.");
  } else {
    addCheck("publication_series_valid", Boolean(series), "Série de publicação identificada.", "warning");
  }

  if (series === "III") {
    const thirdSeriesAuthorized = accessPolicy === "contract_active"
      && field(sourceRegistry, "thirdSeriesAuthorized", "third_series_authorized") === true
      && Boolean(parseIsoDate(String(field(sourceRegistry, "contractVerifiedAt", "contract_verified_at") ?? "").slice(0, 10)));
    addCheck("third_series_contract", thirdSeriesAuthorized, "A III Série exige contrato directo verificado e autorização expressa.");
  }

  const publicationDate = parseIsoDate(publishedOn);
  const effectiveFrom = parseIsoDate(effectiveFromValue);
  const effectiveUntil = effectiveUntilValue ? parseIsoDate(effectiveUntilValue) : null;
  if (effectiveFromValue && !effectiveFrom) {
    addCheck("effective_date_valid", false, "A data de entrada em vigor tem formato inválido.", "warning");
  }
  if (effectiveUntilValue && !effectiveUntil) {
    addCheck("effective_until_valid", false, "A data final de vigência tem formato inválido.", "warning");
  }
  if (effectiveFrom && effectiveUntil && effectiveUntil < effectiveFrom) {
    addCheck("effective_period_consistent", false, "A data final de vigência antecede a data inicial.");
  }
  if (effectiveFrom && publicationDate && effectiveFrom < publicationDate) {
    addCheck("effective_date_precedes_publication", false, "A data de produção de efeitos antecede a publicação e exige confirmação de retroactividade.", "warning");
  }

  let documentSha256 = "";
  let hashKind = "";
  const documentBytes = field(document, "documentBytes", "document_bytes");
  if (documentBytes instanceof Uint8Array) {
    documentSha256 = await sha256Hex(documentBytes);
    hashKind = "original_document_bytes";
  } else if (extractedText) {
    documentSha256 = await sha256Hex(extractedText);
    hashKind = "extracted_text_only";
    addCheck("original_file_hash_available", false, "Não foram fornecidos os bytes do ficheiro original; o hash calculado identifica apenas o texto extraído.", "warning");
  } else {
    addCheck("document_hash_available", false, "Não foi possível calcular o hash do documento.");
  }

  const suppliedHash = clean(field(document, "documentSha256", "document_sha256")).toLowerCase();
  if (suppliedHash) {
    const hashFormatValid = /^[a-f0-9]{64}$/.test(suppliedHash);
    if (!hashFormatValid) {
      addCheck("document_hash_format", false, "O SHA-256 declarado tem formato inválido.");
    } else if (hashKind === "original_document_bytes") {
      addCheck("document_hash_matches", suppliedHash === documentSha256, "O SHA-256 declarado coincide com o conteúdo recebido.");
    } else {
      addCheck("document_hash_verifiable", false, "O hash declarado não pode ser confrontado sem os bytes do ficheiro original.", "warning");
    }
  }

  const externalReference = clean(field(document, "externalReference", "external_reference"));
  const duplicate = existingDocuments.some((item) =>
    (Boolean(documentSha256) && clean(field(item, "documentSha256", "document_sha256")).toLowerCase() === documentSha256)
    || (Boolean(externalReference) && clean(field(item, "externalReference", "external_reference")) === externalReference)
  );
  addCheck("duplicate_document", !duplicate, duplicate ? "O documento ou a referência externa já existe no registo." : "Não foi encontrada duplicação exacta nos registos fornecidos.");

  const references = extractActReferences(extractedText);
  const matchingReference = references.find((reference) =>
    normalizeActType(reference.actType) === normalizeActType(actType)
    && reference.actNumber === actNumber
    && reference.actYear === normalizeYear(actYear)
  );
  const hasRecognizedReference = references.length > 0;
  addCheck("metadata_matches_document_text", matchingReference !== undefined,
    hasRecognizedReference
      ? "A identificação do diploma no texto corresponde aos metadados."
      : "Não foi possível confirmar a identificação do diploma a partir do texto.",
    hasRecognizedReference && actType && actNumber && Number.isInteger(actYear) ? "blocking" : "warning");

  const legalSignals = analyseLegalSignals(extractedText);
  const rejected = checks.some((check) => !check.passed && check.severity === "blocking");
  const inconclusive = !rejected && (checks.some((check) => !check.passed) || !matchingReference);
  const status = rejected
    ? VALIDATION_STATUS.REJECTED
    : inconclusive
      ? VALIDATION_STATUS.INCONCLUSIVE
      : VALIDATION_STATUS.VALIDATED;

  return {
    status,
    checks,
    blockers,
    warnings,
    documentSha256,
    hashKind,
    duplicate,
    legalSignals,
    legalStatusAssessment: "UNVERIFIED",
    humanLegalReviewRequired: true,
    humanApprovalRequired: true,
    canApproveLegally: false,
    documentaryValidationComplete: status === VALIDATION_STATUS.VALIDATED,
    eligibleForIngestionReview: status === VALIDATION_STATUS.VALIDATED,
    canIngestAutomatically: false,
    generatedAt: new Date().toISOString(),
  };
}

export const legalValidationStatuses = VALIDATION_STATUS;
