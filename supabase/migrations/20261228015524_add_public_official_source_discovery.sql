insert into public.legal_source_registry
  (slug,name,institution,source_type,authority_level,canonical_url,alternate_urls,series_scope,
   access_policy,is_official,is_listed,discovery_enabled,ingestion_enabled,third_series_authorized,
   policy_notes,metadata)
values
(
  'sic-legislacao',
  'Serviço de Investigação Criminal — Índice de legislação',
  'Serviço de Investigação Criminal (Ministério do Interior)',
  'ministry',
  'official_institutional_copy',
  'https://sic.gov.ao/legislacao/',
  array['https://sic.gov.ao/wp-content/uploads/2021/10/codigo-penal-angolano-lei-no-3820-de-11-de-novembro_2021-05-08-06-18-59-864.pdf'],
  array[]::text[],
  'access_to_verify',
  true,true,true,false,false,
  'Índice público do SIC com referências a diplomas. O PDF ligado para a Lei n.º 38/20 contém aviso de direitos da LexLink; manter descoberta activa, mas não ingerir automaticamente até confirmar a licença da cópia ou obter o PDF oficial directo do Diário da República.',
  '{"discovery_only_until_rights_verified":true,"linked_pdf_has_lexlink_notice":true,"institutional_page":true}'::jsonb
),
(
  'minjusdh-legislacao',
  'Ministério da Justiça e dos Direitos Humanos — Portal institucional',
  'Ministério da Justiça e dos Direitos Humanos',
  'ministry',
  'official_institutional_copy',
  'https://minjusdh.gov.ao/',
  array[]::text[],
  array[]::text[],
  'access_to_verify',
  true,true,true,false,false,
  'Portal institucional para descoberta de informação jurídica e anúncios oficiais. Propostas, notícias e consultas públicas não podem ser ingeridas como diplomas promulgados; activar ingestão apenas após localizar uma área documental pública com PDFs oficiais.',
  '{"discovery_only_until_legal_document_repository_verified":true}'::jsonb
)
on conflict (slug) do update set
  name=excluded.name,
  institution=excluded.institution,
  source_type=excluded.source_type,
  authority_level=excluded.authority_level,
  canonical_url=excluded.canonical_url,
  alternate_urls=excluded.alternate_urls,
  access_policy=excluded.access_policy,
  is_official=excluded.is_official,
  is_listed=excluded.is_listed,
  discovery_enabled=excluded.discovery_enabled,
  ingestion_enabled=excluded.ingestion_enabled,
  third_series_authorized=false,
  policy_notes=excluded.policy_notes,
  metadata=excluded.metadata,
  updated_at=now();
