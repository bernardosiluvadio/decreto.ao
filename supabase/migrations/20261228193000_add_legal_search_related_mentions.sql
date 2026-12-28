-- Read-only related-mention fallback for questions whose strict legal search
-- returns no direct provisions. It preserves the same official-source,
-- visibility, validation and publication-series restrictions.
create or replace function public.search_legal_mentions(
  p_query text,
  p_limit integer default 5
)
returns table (
  act_id uuid,
  version_id uuid,
  provision_id uuid,
  jurisdiction text,
  act_type text,
  act_number text,
  act_year integer,
  official_title text,
  legal_status text,
  published_on date,
  effective_from date,
  effective_until date,
  version_label text,
  provision_type text,
  provision_number text,
  heading text,
  body text,
  source_title text,
  source_url text,
  document_url text,
  source_publication_date date,
  relevance real
)
language sql
stable
security invoker
set search_path = public, extensions, pg_catalog
as $$
  with search_input as (
    select phraseto_tsquery(
      'portuguese'::regconfig,
      left(trim(coalesce(p_query, '')), 180)
    ) as query
  )
  select
    a.id as act_id,
    v.id as version_id,
    p.id as provision_id,
    a.jurisdiction,
    a.act_type,
    a.act_number,
    a.act_year,
    a.official_title,
    a.legal_status,
    a.published_on,
    v.effective_from,
    v.effective_until,
    v.version_label,
    p.provision_type,
    p.provision_number,
    p.heading,
    p.body,
    s.title as source_title,
    s.source_url,
    s.document_url,
    s.publication_date as source_publication_date,
    ts_rank_cd(p.search_vector, search_input.query)::real as relevance
  from public.legal_provisions p
  join public.legal_versions v on v.id = p.version_id
  join public.legal_acts a on a.id = v.act_id
  join public.legal_sources s on s.id = v.source_id
  join public.legal_source_registry r on r.id = s.registry_id
  cross join search_input
  where trim(coalesce(p_query, '')) <> ''
    and numnode(search_input.query) > 0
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
      or (
        r.access_policy = 'contract_active'
        and r.third_series_authorized = true
        and r.contract_verified_at is not null
      )
    )
    and p.search_vector @@ search_input.query
  order by relevance desc, a.published_on desc nulls last
  limit greatest(1, least(coalesce(p_limit, 5), 10));
$$;

revoke all on function public.search_legal_mentions(text, integer) from public;
revoke all on function public.search_legal_mentions(text, integer) from anon;
grant execute on function public.search_legal_mentions(text, integer) to authenticated;

comment on function public.search_legal_mentions(text, integer) is
  'Pesquisa complementar de menções exactas em disposições de fontes oficiais públicas validadas. Não classifica uma menção como norma reguladora; usada apenas quando a pesquisa jurídica estrita não encontra disposições directas.';
