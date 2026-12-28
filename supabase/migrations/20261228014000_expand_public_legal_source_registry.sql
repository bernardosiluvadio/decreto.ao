insert into public.legal_source_registry
  (slug,name,institution,source_type,authority_level,canonical_url,alternate_urls,series_scope,
   access_policy,is_official,is_listed,discovery_enabled,ingestion_enabled,policy_notes,metadata)
values
(
  'cmc-legislacao',
  'Comissão do Mercado de Capitais — Diplomas legais',
  'Comissão do Mercado de Capitais',
  'regulator',
  'official_regulator',
  'https://www.cmc.ao/pt-pt/diplomas-legais',
  array['https://www.cmc.ao/pt-pt/leis-e-decretos','https://www.cmc.ao/pt-pt/regulamentos','https://www.cmc.ao/pt-pt/instrucoes'],
  array[]::text[],
  'open_public',
  true,true,true,true,
  'Catálogo oficial da CMC com legislação e PDFs públicos do mercado de valores mobiliários, instituições financeiras e matérias conexas. Cada diploma deve ser identificado e comparado com a publicação original.',
  '{"sector":"mercado_de_capitais","includes_regulations":true,"public_pdf_links":true}'::jsonb
),
(
  'bna-legislacao',
  'Banco Nacional de Angola — Legislação',
  'Banco Nacional de Angola',
  'regulator',
  'official_regulator',
  'https://www.bna.ao/',
  array[]::text[],
  array[]::text[],
  'access_to_verify',
  true,true,true,false,
  'Fonte pública identificada, mas a rota exacta e as condições de acesso ao arquivo jurídico ainda carecem de confirmação. Não ingerir automaticamente antes de validar os URLs e a natureza oficial de cada ficheiro.',
  '{"sector":"banca_e_sistema_financeiro","discovery_only_until_verified":true}'::jsonb
)
on conflict (slug) do update set
  name=excluded.name,
  institution=excluded.institution,
  source_type=excluded.source_type,
  authority_level=excluded.authority_level,
  canonical_url=excluded.canonical_url,
  alternate_urls=excluded.alternate_urls,
  series_scope=excluded.series_scope,
  access_policy=excluded.access_policy,
  is_official=excluded.is_official,
  is_listed=excluded.is_listed,
  discovery_enabled=excluded.discovery_enabled,
  ingestion_enabled=excluded.ingestion_enabled,
  policy_notes=excluded.policy_notes,
  metadata=excluded.metadata,
  updated_at=now();
