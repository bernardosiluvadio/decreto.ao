-- Read-only operational views for corpus quality and controlled backfills.
-- This migration does not alter existing legal records or invent legal statuses.

create or replace view public.legal_corpus_quality_dashboard
with (security_invoker = true)
as
select
  (select count(*) from public.legal_acts) as total_acts,
  (select count(*) from public.legal_versions) as total_versions,
  (select count(*) from public.legal_provisions) as total_provisions,
  (select count(*) from public.legal_provisions where embedding is not null) as embedded_provisions,
  (select count(*) from public.legal_provisions where embedding is null) as provisions_missing_embeddings,
  (select count(*) from public.legal_sources where is_public = true and validation_status = 'validated') as validated_public_sources,
  (select count(*) from public.legal_acts where legal_status = 'unverified') as acts_with_unverified_legal_status,
  (select count(*) from public.legal_act_relations) as recorded_act_relations,
  (select count(*) from public.legal_act_status_history) as recorded_status_events,
  case
    when (select count(*) from public.legal_provisions) = 0 then 0::numeric
    else round(
      100.0 * (select count(*) from public.legal_provisions where embedding is not null)
      / (select count(*) from public.legal_provisions), 2
    )
  end as embedding_coverage_percent;

create or replace view public.legal_act_review_queue
with (security_invoker = true)
as
select
  a.id as act_id,
  a.act_type,
  a.act_number,
  a.act_year,
  a.official_title,
  a.legal_status,
  a.published_on,
  a.effective_from,
  s.id as source_id,
  s.title as source_title,
  s.source_url,
  s.document_url,
  s.validation_status as source_validation_status,
  s.document_sha256,
  array_remove(array[
    case when a.legal_status = 'unverified' then 'legal_status_requires_legal_review' end,
    case when a.published_on is null then 'publication_date_missing' end,
    case when a.effective_from is null then 'effective_date_requires_review' end,
    case when s.validation_status <> 'validated' then 'source_not_validated' end,
    case when s.document_sha256 is null then 'source_hash_missing' end,
    case when not exists (
      select 1 from public.legal_act_status_history h
      where h.act_id = a.id and h.validation_status = 'validated' and h.is_public = true
    ) then 'no_validated_public_status_evidence' end
  ], null) as review_flags
from public.legal_acts a
join public.legal_sources s on s.id = a.source_id
where a.legal_status = 'unverified'
   or a.published_on is null
   or a.effective_from is null
   or s.validation_status <> 'validated'
   or s.document_sha256 is null
   or not exists (
     select 1 from public.legal_act_status_history h
     where h.act_id = a.id and h.validation_status = 'validated' and h.is_public = true
   );

create or replace view public.legal_embedding_backfill_queue
with (security_invoker = true)
as
select
  p.id as provision_id,
  p.version_id,
  a.id as act_id,
  a.act_type,
  a.act_number,
  a.act_year,
  a.official_title,
  p.provision_type,
  p.provision_number,
  p.heading,
  p.body,
  length(coalesce(p.heading, '') || ' ' || p.body) as content_characters,
  p.content_sha256,
  s.source_url,
  s.document_url
from public.legal_provisions p
join public.legal_versions v on v.id = p.version_id
join public.legal_acts a on a.id = v.act_id
join public.legal_sources s on s.id = v.source_id
join public.legal_source_registry r on r.id = s.registry_id
where p.embedding is null
  and p.is_public = true
  and v.is_public = true
  and v.is_verified = true
  and a.is_public = true
  and s.is_public = true
  and s.validation_status = 'validated'
  and r.is_official = true
  and r.is_listed = true
  and r.ingestion_enabled = true
  and r.access_policy in ('open_public', 'open_public_partial', 'contract_active')
  and (
    s.publication_series is distinct from 'III'
    or (r.access_policy = 'contract_active' and r.third_series_authorized = true and r.contract_verified_at is not null)
  );

revoke all on public.legal_corpus_quality_dashboard from anon, authenticated;
revoke all on public.legal_act_review_queue from anon, authenticated;
revoke all on public.legal_embedding_backfill_queue from anon, authenticated;
grant select on public.legal_corpus_quality_dashboard to service_role;
grant select on public.legal_act_review_queue to service_role;
grant select on public.legal_embedding_backfill_queue to service_role;

comment on view public.legal_corpus_quality_dashboard is
  'Indicadores de cobertura, validação e embeddings do corpus jurídico; acesso operacional service_role.';
comment on view public.legal_act_review_queue is
  'Fila de revisão humana de estado jurídico e evidência documental; nunca altera automaticamente a vigência.';
comment on view public.legal_embedding_backfill_queue is
  'Fila de artigos elegíveis para embeddings vector(1536), apenas de fontes públicas autorizadas e verificadas.';
