import test from "node:test";
import assert from "node:assert/strict";
import { validateLegalDocument, legalValidationStatuses } from "../supabase/functions/_shared/legal-document-validation.mjs";

const sourceRegistry = {
  slug: "diariodarepublica-i-serie",
  canonicalUrl: "https://diariodarepublica.gov.ao/",
  alternateUrls: ["https://www.diariodarepublica.gov.ao/"],
  isOfficial: true,
  isListed: true,
  discoveryEnabled: true,
  ingestionEnabled: true,
  accessPolicy: "open_public",
};

const documentText = "LEI N.º 5/20, DE 27 DE JANEIRO. Aprova o regime jurídico aplicável. A presente lei estabelece normas e disposições gerais. A presente lei entra em vigor na data da sua publicação. São revogadas as disposições que contrariem o presente diploma.";
const bytes = new TextEncoder().encode("pdf-binary-placeholder-for-deterministic-test");

function validDocument(overrides = {}) {
  return {
    officialTitle: "Lei n.º 5/20 — Regime Jurídico",
    actType: "Lei",
    actNumber: "5",
    actYear: 2020,
    publishedOn: "2020-01-27",
    effectiveFrom: "2020-01-27",
    publicationSeries: "I",
    sourceUrl: "https://diariodarepublica.gov.ao/",
    documentUrl: "https://diariodarepublica.gov.ao/documentos/lei-5-20.pdf",
    extractedText: documentText,
    documentBytes: bytes,
    ...overrides,
  };
}

test("validates documentary metadata and exact text identity without approving legal force", async () => {
  const result = await validateLegalDocument({ document: validDocument(), sourceRegistry });
  assert.equal(result.status, legalValidationStatuses.VALIDATED);
  assert.equal(result.legalStatusAssessment, "UNVERIFIED");
  assert.equal(result.humanLegalReviewRequired, true);
  assert.equal(result.humanApprovalRequired, true);
  assert.equal(result.canApproveLegally, false);
  assert.equal(result.canIngestAutomatically, false);
  assert.equal(result.eligibleForIngestionReview, true);
  assert.match(result.documentSha256, /^[a-f0-9]{64}$/);
  assert.equal(result.hashKind, "original_document_bytes");
});

test("returns INCONCLUSIVO when metadata or original-file evidence is incomplete", async () => {
  const result = await validateLegalDocument({
    document: validDocument({ actNumber: "", documentBytes: undefined, documentSha256: undefined }),
    sourceRegistry,
  });
  assert.equal(result.status, legalValidationStatuses.INCONCLUSIVE);
  assert.ok(result.warnings.includes("metadata_act_number"));
  assert.ok(result.warnings.includes("original_file_hash_available"));
  assert.equal(result.canIngestAutomatically, false);
});

test("rejects a source outside the registered official domains", async () => {
  const result = await validateLegalDocument({
    document: validDocument({ documentUrl: "https://example.org/lei.pdf" }),
    sourceRegistry,
  });
  assert.equal(result.status, legalValidationStatuses.REJECTED);
  assert.ok(result.blockers.includes("document_url_registered_host"));
});

test("rejects an exact duplicate by SHA-256 or external reference", async () => {
  const first = await validateLegalDocument({ document: validDocument(), sourceRegistry });
  const result = await validateLegalDocument({
    document: validDocument({ documentSha256: first.documentSha256, externalReference: "DR-I-10-2020" }),
    sourceRegistry,
    existingDocuments: [{ documentSha256: first.documentSha256, externalReference: "DR-I-10-2020" }],
  });
  assert.equal(result.status, legalValidationStatuses.REJECTED);
  assert.equal(result.duplicate, true);
});

test("keeps access_to_verify sources inconclusive instead of rejecting the document as invalid", async () => {
  const result = await validateLegalDocument({
    document: validDocument(),
    sourceRegistry: { ...sourceRegistry, accessPolicy: "access_to_verify", ingestionEnabled: false },
  });
  assert.equal(result.status, legalValidationStatuses.INCONCLUSIVE);
  assert.ok(result.warnings.includes("source_registry_authorized"));
});

test("rejects sources explicitly excluded by owner policy", async () => {
  const result = await validateLegalDocument({
    document: validDocument(),
    sourceRegistry: { ...sourceRegistry, accessPolicy: "excluded_by_owner", ingestionEnabled: false },
  });
  assert.equal(result.status, legalValidationStatuses.REJECTED);
  assert.ok(result.blockers.includes("source_registry_authorized"));
});

test("blocks the Third Series unless a direct verified contract and explicit authorization exist", async () => {
  const result = await validateLegalDocument({
    document: validDocument({ publicationSeries: "III" }),
    sourceRegistry,
  });
  assert.equal(result.status, legalValidationStatuses.REJECTED);
  assert.ok(result.blockers.includes("third_series_contract"));
});

test("does not classify amendments, repeals or entry-into-force language as a final legal status", async () => {
  const result = await validateLegalDocument({ document: validDocument(), sourceRegistry });
  assert.ok(result.legalSignals.hasRepealClause);
  assert.ok(result.legalSignals.hasEntryIntoForceClause);
  assert.equal(result.legalStatusAssessment, "UNVERIFIED");
  assert.equal(result.canApproveLegally, false);
});

test("rejects metadata that contradicts the act identifier extracted from the document", async () => {
  const result = await validateLegalDocument({
    document: validDocument({ actNumber: "9" }),
    sourceRegistry,
  });
  assert.equal(result.status, legalValidationStatuses.REJECTED);
  assert.ok(result.blockers.includes("metadata_matches_document_text"));
});

test("accepts the database snake_case contract used by the Supabase schema", async () => {
  const dbDocument = {
    official_title: "Lei n.º 5/20 — Regime Jurídico",
    act_type: "Lei",
    act_number: "5",
    act_year: 2020,
    published_on: "2020-01-27",
    effective_from: "2020-01-27",
    publication_series: "I",
    source_url: "https://diariodarepublica.gov.ao/",
    document_url: "https://diariodarepublica.gov.ao/documentos/lei-5-20.pdf",
    full_text: documentText,
    document_bytes: bytes,
  };
  const dbRegistry = {
    canonical_url: "https://diariodarepublica.gov.ao/",
    alternate_urls: ["https://www.diariodarepublica.gov.ao/"],
    is_official: true,
    is_listed: true,
    discovery_enabled: true,
    ingestion_enabled: true,
    access_policy: "open_public",
  };
  const result = await validateLegalDocument({ document: dbDocument, sourceRegistry: dbRegistry });
  assert.equal(result.status, legalValidationStatuses.VALIDATED);
});

test("rejects spoofed subdomains that only contain an official domain as a suffix", async () => {
  const result = await validateLegalDocument({
    document: validDocument({ documentUrl: "https://diariodarepublica.gov.ao.attacker.example/lei.pdf" }),
    sourceRegistry,
  });
  assert.equal(result.status, legalValidationStatuses.REJECTED);
});

test("does not treat a supplied file hash as verified when only extracted text is available", async () => {
  const result = await validateLegalDocument({
    document: validDocument({ documentBytes: undefined, documentSha256: "a".repeat(64) }),
    sourceRegistry,
  });
  assert.equal(result.status, legalValidationStatuses.INCONCLUSIVE);
  assert.ok(result.warnings.includes("document_hash_verifiable"));
});

test("returns candidate legal relations as review signals, not as verified relationships", async () => {
  const result = await validateLegalDocument({
    document: validDocument({ extractedText: documentText + " A presente lei altera a Lei n.º 10/18 e revoga a Lei n.º 2/20." }),
    sourceRegistry,
  });
  assert.ok(result.legalSignals.candidateRelations.some((item) => item.relationType === "amended_by"));
  assert.ok(result.legalSignals.candidateRelations.some((item) => item.relationType === "repealed_by"));
  assert.equal(result.legalStatusAssessment, "UNVERIFIED");
});
