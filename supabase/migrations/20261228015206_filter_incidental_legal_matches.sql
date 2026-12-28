create or replace function public.search_legal_provisions(
  p_query text,
  p_limit integer default 8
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
    select
      websearch_to_tsquery('portuguese'::regconfig, left(trim(coalesce(p_query, '')), 500)) as query,
      to_tsvector('portuguese'::regconfig, left(trim(coalesce(p_query, '')), 500)) as query_vector
  ),
  query_terms as (
    select
      array_agg(token.lexeme) filter (where length(token.lexeme) > 2) as terms,
      count(*) filter (where length(token.lexeme) > 2) as term_count
    from search_input
    cross join lateral unnest(tsvector_to_array(search_input.query_vector)) as token(lexeme)
  ),
  candidates as (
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
      ts_rank_cd(p.search_vector, search_input.query)::real as relevance,
      case
        when query_terms.term_count is null or query_terms.term_count = 0 then 0::real
        else (
          select count(*)::real / query_terms.term_count
          from unnest(query_terms.terms) as term(lexeme)
          where term.lexeme = any(
            tsvector_to_array(
              to_tsvector(
                'portuguese'::regconfig,
                coalesce(a.official_title, '') || ' ' || coalesce(p.heading, '')
              )
            )
          )
        )
      end as context_coverage
    from public.legal_provisions p
    join public.legal_versions v on v.id = p.version_id
    join public.legal_acts a on a.id = v.act_id
    join public.legal_sources s on s.id = v.source_id
    join public.legal_source_registry r on r.id = s.registry_id
    cross join search_input
    cross join query_terms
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
  )
  select
    c.act_id,
    c.version_id,
    c.provision_id,
    c.jurisdiction,
    c.act_type,
    c.act_number,
    c.act_year,
    c.official_title,
    c.legal_status,
    c.published_on,
    c.effective_from,
    c.effective_until,
    c.version_label,
    c.provision_type,
    c.provision_number,
    c.heading,
    c.body,
    c.source_title,
    c.source_url,
    c.document_url,
    c.source_publication_date,
    c.relevance
  from candidates c
  where c.context_coverage >= 0.5
     or c.relevance >= 0.12
  order by c.relevance desc
  limit greatest(1, least(coalesce(p_limit, 8), 20));
$$;

comment on function public.search_legal_provisions(text, integer) is
  'Pesquisa full-text em português com filtro de cobertura contextual; exclui menções incidentais sem contexto suficiente e apenas considera fontes oficiais públicas autorizadas. A III Série permanece excluída.';
