-- Legal lifecycle and instrument relationships.
-- This migration adds governance structures only: it does not ingest documents,
-- change existing legal statuses, or alter the source registry.

create table if not exists public.legal_act_relations (
  id uuid primary key default gen_random_uuid(),
  from_act_id uuid not null references public.legal_acts(id) on delete restrict,
  to_act_id uuid not null references public.legal_acts(id) on delete restrict,
  relation_type text not null check (relation_type in (
    'amended_by',
    'repealed_by',
    'revokes',
    'rectifies',
    'regulates',
    'implements',
    'consolidates',
    'cites',
    'supersedes'
  )),
  effective_on date,
  evidence_excerpt text not null check (length(trim(evidence_excerpt)) > 0),
  source_id uuid not null references public.legal_sources(id) on delete restrict,
  validation_status text not null default 'pending'
    check (validation_status in ('pending', 'validated', 'rejected')),
  is_public boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (from_act_id <> to_act_id),
  unique (from_act_id, to_act_id, relation_type, source_id)
);

create index if not exists legal_act_relations_from_timeline_idx
  on public.legal_act_relations (from_act_id, effective_on desc);
create index if not exists legal_act_relations_to_timeline_idx
  on public.legal_act_relations (to_act_id, effective_on desc);
create index if not exists legal_act_relations_source_idx
  on public.legal_act_relations (source_id, validation_status);

alter table public.legal_act_relations enable row level security;

drop policy if exists "Public can read validated legal act relations"
  on public.legal_act_relations;
create policy "Public can read validated legal act relations"
  on public.legal_act_relations
  for select to anon, authenticated
  using (
    is_public = true
    and validation_status = 'validated'
    and exists (
      select 1
      from public.legal_sources s
      join public.legal_source_registry r on r.id = s.registry_id
      where s.id = legal_act_relations.source_id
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
    )
  );

drop policy if exists "Service role can manage legal act relations"
  on public.legal_act_relations;
create policy "Service role can manage legal act relations"
  on public.legal_act_relations
  for all to service_role
  using (true)
  with check (true);

grant select on public.legal_act_relations to anon, authenticated;
grant all on public.legal_act_relations to service_role;

create table if not exists public.legal_act_status_history (
  id uuid primary key default gen_random_uuid(),
  act_id uuid not null references public.legal_acts(id) on delete restrict,
  previous_status text check (previous_status is null or previous_status in (
    'draft', 'in_force', 'amended', 'partially_repealed', 'repealed',
    'historical', 'under_review', 'unverified'
  )),
  new_status text not null check (new_status in (
    'draft', 'in_force', 'amended', 'partially_repealed', 'repealed',
    'historical', 'under_review', 'unverified'
  )),
  reason text not null check (length(trim(reason)) > 0),
  source_id uuid not null references public.legal_sources(id) on delete restrict,
  validation_status text not null default 'pending'
    check (validation_status in ('pending', 'validated', 'rejected')),
  is_public boolean not null default false,
  recorded_by uuid references auth.users(id) on delete set null,
  recorded_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists legal_act_status_history_timeline_idx
  on public.legal_act_status_history (act_id, recorded_at desc);
create index if not exists legal_act_status_history_source_idx
  on public.legal_act_status_history (source_id, validation_status);

alter table public.legal_act_status_history enable row level security;

drop policy if exists "Public can read validated legal status history"
  on public.legal_act_status_history;
create policy "Public can read validated legal status history"
  on public.legal_act_status_history
  for select to anon, authenticated
  using (
    is_public = true
    and validation_status = 'validated'
    and exists (
      select 1
      from public.legal_sources s
      join public.legal_source_registry r on r.id = s.registry_id
      where s.id = legal_act_status_history.source_id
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
    )
  );

drop policy if exists "Service role can append legal status history"
  on public.legal_act_status_history;
create policy "Service role can append legal status history"
  on public.legal_act_status_history
  for insert to service_role
  with check (true);

grant select on public.legal_act_status_history to anon, authenticated;
grant insert on public.legal_act_status_history to service_role;

create or replace function public.get_legal_act_timeline(p_act_id uuid)
returns table (
  relation_id uuid,
  relation_direction text,
  relation_type text,
  related_act_id uuid,
  related_act_type text,
  related_act_number text,
  related_act_year integer,
  related_act_title text,
  related_legal_status text,
  effective_on date,
  evidence_excerpt text,
  source_title text,
  source_url text
)
language sql
stable
security invoker
set search_path = public, pg_catalog
as $$
  select
    rel.id,
    'outgoing'::text,
    rel.relation_type,
    target.id,
    target.act_type,
    target.act_number,
    target.act_year,
    target.official_title,
    target.legal_status,
    rel.effective_on,
    rel.evidence_excerpt,
    src.title,
    coalesce(src.document_url, src.source_url)
  from public.legal_act_relations rel
  join public.legal_acts target on target.id = rel.to_act_id
  join public.legal_sources src on src.id = rel.source_id
  where rel.from_act_id = p_act_id
    and rel.is_public = true
    and rel.validation_status = 'validated'

  union all

  select
    rel.id,
    'incoming'::text,
    rel.relation_type,
    origin.id,
    origin.act_type,
    origin.act_number,
    origin.act_year,
    origin.official_title,
    origin.legal_status,
    rel.effective_on,
    rel.evidence_excerpt,
    src.title,
    coalesce(src.document_url, src.source_url)
  from public.legal_act_relations rel
  join public.legal_acts origin on origin.id = rel.from_act_id
  join public.legal_sources src on src.id = rel.source_id
  where rel.to_act_id = p_act_id
    and rel.is_public = true
    and rel.validation_status = 'validated'
  order by effective_on desc nulls last, related_act_year desc, related_act_number;
$$;

revoke all on function public.get_legal_act_timeline(uuid) from public;
grant execute on function public.get_legal_act_timeline(uuid) to anon, authenticated;
