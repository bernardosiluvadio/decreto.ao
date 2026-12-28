create extension if not exists vector with schema extensions;

create table if not exists public.legal_sources (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in (
    'diario_republica', 'imprensa_nacional', 'tribunal', 'institucional', 'other'
  )),
  title text not null,
  issuing_body text,
  source_url text not null,
  document_url text,
  publication_date date,
  document_sha256 text,
  validation_status text not null default 'pending'
    check (validation_status in ('pending', 'validated', 'rejected')),
  validation_notes text,
  validated_at timestamptz,
  validated_by uuid,
  is_public boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint legal_sources_sha256_format
    check (document_sha256 is null or document_sha256 ~ '^[a-fA-F0-9]{64}$')
);

create unique index if not exists legal_sources_document_sha256_uidx
  on public.legal_sources (document_sha256)
  where document_sha256 is not null;

create table if not exists public.legal_acts (
  id uuid primary key default gen_random_uuid(),
  jurisdiction text not null default 'AO' check (jurisdiction = 'AO'),
  act_type text not null,
  act_number text not null,
  act_year integer not null check (act_year between 1800 and 2200),
  official_title text not null,
  legal_status text not null default 'unverified'
    check (legal_status in (
      'draft', 'in_force', 'amended', 'partially_repealed', 'repealed',
      'historical', 'under_review', 'unverified'
    )),
  promulgated_on date,
  published_on date,
  effective_from date,
  effective_until date,
  source_id uuid not null references public.legal_sources(id) on delete restrict,
  is_public boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (jurisdiction, act_type, act_number, act_year),
  check (effective_until is null or effective_from is null or effective_until >= effective_from)
);

create table if not exists public.legal_versions (
  id uuid primary key default gen_random_uuid(),
  act_id uuid not null references public.legal_acts(id) on delete cascade,
  source_id uuid not null references public.legal_sources(id) on delete restrict,
  version_label text not null default 'original',
  version_number integer not null default 1 check (version_number > 0),
  published_at date,
  effective_from date,
  effective_until date,
  is_consolidated boolean not null default false,
  is_verified boolean not null default false,
  is_public boolean not null default false,
  full_text text,
  text_sha256 text,
  created_at timestamptz not null default now(),
  unique (act_id, version_number),
  check (effective_until is null or effective_from is null or effective_until >= effective_from)
);

create table if not exists public.legal_provisions (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.legal_versions(id) on delete cascade,
  parent_id uuid references public.legal_provisions(id) on delete cascade,
  provision_type text not null default 'article'
    check (provision_type in ('book', 'part', 'title', 'chapter', 'section', 'article', 'paragraph', 'number', 'alinea', 'annex', 'other')),
  provision_number text,
  heading text,
  body text not null,
  ordinal integer not null default 0,
  is_public boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  embedding extensions.vector(1536),
  search_vector tsvector generated always as (
    to_tsvector('portuguese'::regconfig, coalesce(heading, '') || ' ' || coalesce(body, ''))
  ) stored,
  content_sha256 text,
  created_at timestamptz not null default now()
);

create index if not exists legal_acts_jurisdiction_status_idx
  on public.legal_acts (jurisdiction, legal_status, published_on desc);

create index if not exists legal_versions_act_verified_idx
  on public.legal_versions (act_id, is_verified, is_public);

create index if not exists legal_provisions_search_vector_idx
  on public.legal_provisions using gin (search_vector);

create index if not exists legal_provisions_version_ordinal_idx
  on public.legal_provisions (version_id, ordinal);

create index if not exists legal_provisions_embedding_hnsw_idx
  on public.legal_provisions using hnsw (embedding extensions.vector_cosine_ops)
  where embedding is not null;

create table if not exists public.legal_query_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  window_start timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, window_start)
);

alter table public.legal_sources enable row level security;
alter table public.legal_acts enable row level security;
alter table public.legal_versions enable row level security;
alter table public.legal_provisions enable row level security;
alter table public.legal_query_usage enable row level security;

drop policy if exists "Public can read validated legal sources" on public.legal_sources;
create policy "Public can read validated legal sources"
  on public.legal_sources for select to anon, authenticated
  using (is_public = true and validation_status = 'validated');

drop policy if exists "Public can read published legal acts" on public.legal_acts;
create policy "Public can read published legal acts"
  on public.legal_acts for select to anon, authenticated
  using (is_public = true);

drop policy if exists "Public can read verified legal versions" on public.legal_versions;
create policy "Public can read verified legal versions"
  on public.legal_versions for select to anon, authenticated
  using (is_public = true and is_verified = true);

drop policy if exists "Public can read public legal provisions" on public.legal_provisions;
create policy "Public can read public legal provisions"
  on public.legal_provisions for select to anon, authenticated
  using (is_public = true);

grant select on public.legal_sources to anon, authenticated;
grant select on public.legal_acts to anon, authenticated;
grant select on public.legal_versions to anon, authenticated;
grant select on public.legal_provisions to anon, authenticated;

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
    select websearch_to_tsquery('portuguese'::regconfig, left(trim(coalesce(p_query, '')), 500)) as query
  )
  select
    a.id,
    v.id,
    p.id,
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
    s.title,
    s.source_url,
    s.document_url,
    s.publication_date,
    ts_rank_cd(p.search_vector, search_input.query)::real
  from public.legal_provisions p
  join public.legal_versions v on v.id = p.version_id
  join public.legal_acts a on a.id = v.act_id
  join public.legal_sources s on s.id = v.source_id
  cross join search_input
  where trim(coalesce(p_query, '')) <> ''
    and numnode(search_input.query) > 0
    and p.is_public = true
    and v.is_public = true
    and v.is_verified = true
    and a.is_public = true
    and s.is_public = true
    and s.validation_status = 'validated'
    and p.search_vector @@ search_input.query
  order by ts_rank_cd(p.search_vector, search_input.query) desc, p.ordinal asc
  limit greatest(1, least(coalesce(p_limit, 8), 20));
$$;

grant execute on function public.search_legal_provisions(text, integer) to anon, authenticated;

create or replace function public.match_legal_provisions(
  p_embedding extensions.vector(1536),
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
  provision_type text,
  provision_number text,
  heading text,
  body text,
  source_title text,
  source_url text,
  similarity real
)
language sql
stable
security invoker
set search_path = public, extensions, pg_catalog
as $$
  select
    a.id,
    v.id,
    p.id,
    a.jurisdiction,
    a.act_type,
    a.act_number,
    a.act_year,
    a.official_title,
    a.legal_status,
    p.provision_type,
    p.provision_number,
    p.heading,
    p.body,
    s.title,
    s.source_url,
    (1 - (p.embedding <=> p_embedding))::real
  from public.legal_provisions p
  join public.legal_versions v on v.id = p.version_id
  join public.legal_acts a on a.id = v.act_id
  join public.legal_sources s on s.id = v.source_id
  where p_embedding is not null
    and p.embedding is not null
    and p.is_public = true
    and v.is_public = true
    and v.is_verified = true
    and a.is_public = true
    and s.is_public = true
    and s.validation_status = 'validated'
  order by p.embedding <=> p_embedding
  limit greatest(1, least(coalesce(p_limit, 8), 20));
$$;

grant execute on function public.match_legal_provisions(extensions.vector, integer) to authenticated;

create or replace function public.consume_legal_query_quota(p_limit integer default 20)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_user_id uuid := auth.uid();
  v_window timestamptz := date_trunc('hour', now());
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.legal_query_usage (user_id, window_start, request_count)
  values (v_user_id, v_window, 1)
  on conflict (user_id, window_start)
  do update set request_count = public.legal_query_usage.request_count + 1
  returning request_count into v_count;

  return v_count <= greatest(1, least(coalesce(p_limit, 20), 60));
end;
$$;

revoke all on function public.consume_legal_query_quota(integer) from public, anon;
grant execute on function public.consume_legal_query_quota(integer) to authenticated;

comment on table public.legal_sources is 'Fontes documentais do ordenamento jurídico angolano; só fontes validadas e explicitamente públicas são expostas.';
comment on table public.legal_acts is 'Diplomas jurídicos angolanos com estado jurídico separado do estado de validação documental.';
comment on table public.legal_versions is 'Versões oficiais ou consolidadas de diplomas, ligadas à fonte documental que as sustenta.';
comment on table public.legal_provisions is 'Artigos e unidades normativas extraídas de versões de diplomas; inclui pesquisa textual portuguesa e embedding vector(1536).';
comment on function public.search_legal_provisions(text, integer) is 'Pesquisa textual em português apenas sobre disposições publicadas e documentalmente validadas.';
comment on function public.match_legal_provisions(extensions.vector, integer) is 'Pesquisa semântica por cosine distance; só devolve disposições públicas e verificadas.';
