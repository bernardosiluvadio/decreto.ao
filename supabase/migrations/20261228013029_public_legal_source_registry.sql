create table if not exists public.legal_source_registry (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  institution text not null,
  source_type text not null check (source_type in ('diario_republica', 'assembleia', 'tribunal', 'regulator', 'ministry', 'publisher')),
  authority_level text not null check (authority_level in ('official_publication', 'official_institutional_copy', 'official_jurisprudence', 'official_regulator')),
  canonical_url text not null,
  alternate_urls text[] not null default '{}',
  series_scope text[] not null default '{}',
  access_policy text not null check (access_policy in ('open_public', 'open_public_partial', 'access_to_verify', 'subscription_only', 'excluded_by_owner', 'contract_active')),
  is_official boolean not null default true,
  is_listed boolean not null default true,
  discovery_enabled boolean not null default true,
  ingestion_enabled boolean not null default false,
  third_series_authorized boolean not null default false,
  contract_verified_at timestamptz,
  policy_notes text,
  metadata jsonb not null default '{}'::jsonb,
  last_discovered_at timestamptz,
  last_ingested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not third_series_authorized or (access_policy = 'contract_active' and contract_verified_at is not null))
);

alter table public.legal_source_registry enable row level security;
drop policy if exists "Public can read listed legal source registry" on public.legal_source_registry;
create policy "Public can read listed legal source registry" on public.legal_source_registry
  for select to anon, authenticated using (is_listed = true);
grant select on public.legal_source_registry to anon, authenticated;
grant all on public.legal_source_registry to service_role;

alter table public.legal_sources
  add column if not exists registry_id uuid references public.legal_source_registry(id) on delete restrict,
  add column if not exists publication_series text check (publication_series is null or publication_series in ('I','II','III')),
  add column if not exists external_reference text;

create index if not exists legal_sources_registry_publication_idx on public.legal_sources (registry_id, publication_date desc);
create unique index if not exists legal_sources_registry_external_reference_uidx
  on public.legal_sources (registry_id, external_reference) where external_reference is not null;

create or replace function public.enforce_legal_source_access()
returns trigger language plpgsql security invoker set search_path = pg_catalog, public as $$
declare v_registry public.legal_source_registry%rowtype;
begin
  if new.registry_id is null then raise exception 'A legal source must be linked to the public legal source registry'; end if;
  select * into v_registry from public.legal_source_registry where id = new.registry_id;
  if not found or v_registry.is_official is not true then raise exception 'Only registered official sources may enter the legal corpus'; end if;
  if v_registry.discovery_enabled is not true or v_registry.ingestion_enabled is not true
     or v_registry.access_policy not in ('open_public','open_public_partial','contract_active') then
    raise exception 'The source registry does not authorize legal-document ingestion';
  end if;
  if new.publication_series = 'III' then
    if v_registry.access_policy <> 'contract_active' or v_registry.third_series_authorized is not true or v_registry.contract_verified_at is null then
      raise exception 'The Imprensa Nacional Third Series is excluded until a direct access contract is verified and separately authorized';
    end if;
  end if;
  if v_registry.slug = 'diariodarepublica-i-serie' and new.publication_series is distinct from 'I' then
    raise exception 'The free Diário da República source is restricted to the I Series';
  end if;
  if v_registry.slug = 'assembleia-diario-republica' and new.publication_series is null then
    raise exception 'Classify the Diário da República series before ingesting a repository item';
  end if;
  if v_registry.slug = 'imprensa-nacional-iii-serie'
     and not (v_registry.access_policy = 'contract_active' and v_registry.third_series_authorized and v_registry.contract_verified_at is not null) then
    raise exception 'Third Series ingestion is disabled by decreto.ao owner policy';
  end if;
  return new;
end;
$$;

drop trigger if exists legal_sources_access_guard on public.legal_sources;
create trigger legal_sources_access_guard before insert or update of registry_id, publication_series
  on public.legal_sources for each row execute function public.enforce_legal_source_access();

drop policy if exists "Public can read validated legal sources" on public.legal_sources;
create policy "Public can read validated legal sources" on public.legal_sources for select to anon, authenticated using (
  is_public = true and validation_status = 'validated'
  and exists (
    select 1 from public.legal_source_registry r
    where r.id = legal_sources.registry_id and r.is_official = true and r.is_listed = true and r.ingestion_enabled = true
      and r.access_policy in ('open_public','open_public_partial','contract_active')
      and (legal_sources.publication_series is distinct from 'III'
        or (r.access_policy = 'contract_active' and r.third_series_authorized and r.contract_verified_at is not null))
  )
);

drop policy if exists "Public can read published legal acts" on public.legal_acts;
create policy "Public can read published legal acts" on public.legal_acts for select to anon, authenticated using (
  is_public = true and exists (
    select 1 from public.legal_sources s join public.legal_source_registry r on r.id=s.registry_id
    where s.id=legal_acts.source_id and s.is_public=true and s.validation_status='validated'
      and r.is_official=true and r.ingestion_enabled=true and r.access_policy in ('open_public','open_public_partial','contract_active')
      and (s.publication_series is distinct from 'III' or (r.access_policy='contract_active' and r.third_series_authorized and r.contract_verified_at is not null))
  )
);

drop policy if exists "Public can read verified legal versions" on public.legal_versions;
create policy "Public can read verified legal versions" on public.legal_versions for select to anon, authenticated using (
  is_public = true and is_verified = true and exists (
    select 1 from public.legal_sources s join public.legal_source_registry r on r.id=s.registry_id
    where s.id=legal_versions.source_id and s.is_public=true and s.validation_status='validated'
      and r.is_official=true and r.ingestion_enabled=true and r.access_policy in ('open_public','open_public_partial','contract_active')
      and (s.publication_series is distinct from 'III' or (r.access_policy='contract_active' and r.third_series_authorized and r.contract_verified_at is not null))
  )
);

drop policy if exists "Public can read public legal provisions" on public.legal_provisions;
create policy "Public can read public legal provisions" on public.legal_provisions for select to anon, authenticated using (
  is_public = true and exists (
    select 1 from public.legal_versions v
    join public.legal_sources s on s.id=v.source_id
    join public.legal_source_registry r on r.id=s.registry_id
    where v.id=legal_provisions.version_id and v.is_public=true and v.is_verified=true
      and s.is_public=true and s.validation_status='validated'
      and r.is_official=true and r.ingestion_enabled=true and r.access_policy in ('open_public','open_public_partial','contract_active')
      and (s.publication_series is distinct from 'III' or (r.access_policy='contract_active' and r.third_series_authorized and r.contract_verified_at is not null))
  )
);

create or replace function public.search_legal_provisions(p_query text, p_limit integer default 8)
returns table (
  act_id uuid, version_id uuid, provision_id uuid, jurisdiction text, act_type text, act_number text,
  act_year integer, official_title text, legal_status text, published_on date, effective_from date,
  effective_until date, version_label text, provision_type text, provision_number text, heading text,
  body text, source_title text, source_url text, document_url text, source_publication_date date, relevance real
)
language sql stable security invoker set search_path = public, extensions, pg_catalog as $$
  with search_input as (
    select websearch_to_tsquery('portuguese'::regconfig, left(trim(coalesce(p_query,'')),500)) as query
  )
  select a.id,v.id,p.id,a.jurisdiction,a.act_type,a.act_number,a.act_year,a.official_title,a.legal_status,
    a.published_on,v.effective_from,v.effective_until,v.version_label,p.provision_type,p.provision_number,
    p.heading,p.body,s.title,s.source_url,s.document_url,s.publication_date,
    ts_rank_cd(p.search_vector,search_input.query)::real
  from public.legal_provisions p
  join public.legal_versions v on v.id=p.version_id
  join public.legal_acts a on a.id=v.act_id
  join public.legal_sources s on s.id=v.source_id
  join public.legal_source_registry r on r.id=s.registry_id
  cross join search_input
  where trim(coalesce(p_query,''))<>'' and numnode(search_input.query)>0
    and p.is_public=true and v.is_public=true and v.is_verified=true and a.is_public=true
    and s.is_public=true and s.validation_status='validated'
    and r.is_official=true and r.is_listed=true and r.ingestion_enabled=true
    and r.access_policy in ('open_public','open_public_partial','contract_active')
    and (s.publication_series is distinct from 'III'
      or (r.access_policy='contract_active' and r.third_series_authorized and r.contract_verified_at is not null))
    and p.search_vector @@ search_input.query
  order by ts_rank_cd(p.search_vector,search_input.query) desc,p.ordinal asc
  limit greatest(1,least(coalesce(p_limit,8),20));
$$;

create or replace function public.match_legal_provisions(p_embedding extensions.vector(1536),p_limit integer default 8)
returns table (
  act_id uuid,version_id uuid,provision_id uuid,jurisdiction text,act_type text,act_number text,
  act_year integer,official_title text,legal_status text,provision_type text,provision_number text,
  heading text,body text,source_title text,source_url text,similarity real
)
language sql stable security invoker set search_path = public, extensions, pg_catalog as $$
  select a.id,v.id,p.id,a.jurisdiction,a.act_type,a.act_number,a.act_year,a.official_title,a.legal_status,
    p.provision_type,p.provision_number,p.heading,p.body,s.title,s.source_url,
    (1-(p.embedding <=> p_embedding))::real
  from public.legal_provisions p
  join public.legal_versions v on v.id=p.version_id
  join public.legal_acts a on a.id=v.act_id
  join public.legal_sources s on s.id=v.source_id
  join public.legal_source_registry r on r.id=s.registry_id
  where p_embedding is not null and p.embedding is not null and p.is_public=true
    and v.is_public=true and v.is_verified=true and a.is_public=true and s.is_public=true
    and s.validation_status='validated'
    and r.is_official=true and r.is_listed=true and r.ingestion_enabled=true
    and r.access_policy in ('open_public','open_public_partial','contract_active')
    and (s.publication_series is distinct from 'III'
      or (r.access_policy='contract_active' and r.third_series_authorized and r.contract_verified_at is not null))
  order by p.embedding <=> p_embedding
  limit greatest(1,least(coalesce(p_limit,8),20));
$$;

insert into public.legal_source_registry
  (slug,name,institution,source_type,authority_level,canonical_url,alternate_urls,series_scope,
   access_policy,is_official,is_listed,discovery_enabled,ingestion_enabled,policy_notes,metadata)
values
('diariodarepublica-i-serie','Diário da República Online — I Série','Imprensa Nacional, E.P.','diario_republica','official_publication',
 'https://diariodarepublica.gov.ao/',array['https://diariodarepublica.gov.ao/dr/i-serie/'],array['I'],
 'open_public',true,true,true,true,'A I Série é disponibilizada gratuitamente pelo portal oficial. Apenas PDFs oficiais de edições I Série.',
 '{"official_pdf":true,"registration_required":false}'::jsonb),
('assembleia-laws','Repositório da Assembleia Nacional — Leis','Assembleia Nacional','assembleia','official_institutional_copy',
 'https://bi-digital.parlamento.ao/collections/4e9beebc-938d-4c01-a7a4-6c2b39bb14ff',array['https://bi-digital.parlamento.ao/handle/123456789/15'],array[]::text[],
 'open_public',true,true,true,true,'Colecção pública de diplomas aprovados pela Assembleia; confirmar publicação e vigência individualmente.',
 '{"repository":"DSpace","collection":"Leis"}'::jsonb),
('assembleia-diario-republica','Repositório da Assembleia Nacional — Diário da República','Assembleia Nacional','assembleia','official_institutional_copy',
 'https://bi-digital.parlamento.ao/collections/c49c20a6-690a-4358-ba4a-9b6b60b5b157',array[]::text[],array['I','II'],
 'open_public_partial',true,true,true,true,'Classificar a série de cada exemplar antes da ingestão; a III Série permanece bloqueada.',
 '{"repository":"DSpace","series_classification_required":true}'::jsonb),
('tribunal-supremo-legislacao','Tribunal Supremo — Legislação e documentação','Tribunal Supremo','tribunal','official_institutional_copy',
 'https://www.tribunalsupremo.ao/DocumentacaoPublico/Legislacao',array['https://www.tribunalsupremo.ao/'],array[]::text[],
 'open_public',true,true,true,true,'Incluir diplomas e documentos legislativos do portal institucional, mantendo a fonte original e a data da cópia.',
 '{"published_documents_only":true}'::jsonb),
('tribunal-supremo-jurisprudencia','Tribunal Supremo — Jurisprudência publicada','Tribunal Supremo','tribunal','official_jurisprudence',
 'https://www.tribunalsupremo.ao/Jurisprudencia/Sobre',array['https://www.tribunalsupremo.ao/'],array[]::text[],
 'open_public_partial',true,true,true,true,'Incluir apenas decisões identificadas como publicadas no portal oficial.',
 '{"published_decisions_only":true}'::jsonb),
('tribunal-constitucional-legislacao','Tribunal Constitucional — Legislação','Tribunal Constitucional','tribunal','official_institutional_copy',
 'https://www.tribunalconstitucional.ao/pt/leis/',array['https://v2.tribunalconstitucional.ao/paginas/constituicao-republica/'],array[]::text[],
 'open_public_partial',true,true,true,true,'Confirmar a fonte de publicação e a versão vigente no Diário da República.',
 '{"legacy_host":"v2.tribunalconstitucional.ao"}'::jsonb),
('tribunal-constitucional-jurisprudencia','Tribunal Constitucional — Acórdãos e decisões','Tribunal Constitucional','tribunal','official_jurisprudence',
 'https://www.tribunalconstitucional.ao/pt/acordaos/',array['https://v2.tribunalconstitucional.ao/paginas/jurisprudencia/'],array[]::text[],
 'open_public_partial',true,true,true,true,'Incluir acórdãos e decisões publicados pelo Tribunal Constitucional.',
 '{"legacy_host":"v2.tribunalconstitucional.ao"}'::jsonb),
('inacom-legislacao','INACOM — Legislação do sector das comunicações','Instituto Angolano das Comunicações','regulator','official_regulator',
 'https://inacom.gov.ao/legislacao/',array['https://inacom.gov.ao/category/legislacao-lista-em-vigor','https://inacom.gov.ao/legislacao-revogada'],array[]::text[],
 'open_public',true,true,true,true,'Recolher actos publicados pelo regulador, distinguindo vigentes, alterados e revogados.',
 '{"sector":"telecomunicacoes","includes_repealed_material":true}'::jsonb),
('arseg-legislacao','ARSEG — Legislação do mercado segurador','Agência Angolana de Regulação e Supervisão de Seguros','regulator','official_regulator',
 'https://www.arseg.ao/legislacao/legislacao-do-mercado/diplomas-base/',array[]::text[],array[]::text[],
 'open_public',true,true,true,true,'Recolher documentos em ligações públicas oficiais e verificar o acto e a publicação original.',
 '{"sector":"seguros_e_fundos_de_pensoes","direct_public_pdf_links":true}'::jsonb),
('maptss-legislacao-laboral','MAPTSS — Legislação laboral','Ministério da Administração Pública, Trabalho e Segurança Social','ministry','official_institutional_copy',
 'https://maptss.gov.ao/legislacao-laboral/',array['https://maptss.gov.ao/wp-content/uploads/2024/06/Lei-Geral-do-Trabalho-2023.pdf'],array[]::text[],
 'open_public',true,true,true,true,'Incluir PDFs publicados pelo Ministério, confirmando a edição do Diário da República.',
 '{"sector":"trabalho","direct_public_pdf":true}'::jsonb),
('imprensa-nacional-ii-serie','Imprensa Nacional — II Série (acesso por verificar)','Imprensa Nacional, E.P.','publisher','official_publication',
 'https://www.imprensanacional.gov.ao/',array['https://in.lexdata.co.ao/'],array['II'],
 'access_to_verify',true,true,true,false,'Não usar serviços pagos sem acesso autorizado; cópias públicas noutros repositórios oficiais podem ser avaliadas pela sua própria fonte.',
 '{"direct_access_contract_needed_for_paid_channels":true}'::jsonb),
('imprensa-nacional-iii-serie','Imprensa Nacional — III Série (excluída pelo titular do projecto)','Imprensa Nacional, E.P.','publisher','official_publication',
 'https://www.imprensanacional.gov.ao/',array['https://in.lexdata.co.ao/'],array['III'],
 'excluded_by_owner',true,true,false,false,'EXCLUSÃO EXPRESSA: não pesquisar, descarregar, guardar, indexar nem expor a III Série até ao contrato directo e autorização separada.',
 '{"owner_exclusion":true,"contract_required":true}'::jsonb)
on conflict (slug) do update set
  name=excluded.name,institution=excluded.institution,source_type=excluded.source_type,
  authority_level=excluded.authority_level,canonical_url=excluded.canonical_url,alternate_urls=excluded.alternate_urls,
  series_scope=excluded.series_scope,access_policy=excluded.access_policy,is_official=excluded.is_official,
  is_listed=excluded.is_listed,discovery_enabled=excluded.discovery_enabled,ingestion_enabled=excluded.ingestion_enabled,
  third_series_authorized=excluded.third_series_authorized,policy_notes=excluded.policy_notes,metadata=excluded.metadata,updated_at=now();

comment on table public.legal_source_registry is 'Catálogo de fontes jurídicas oficiais autorizadas; controla descoberta, ingestão e exclusão da III Série.';
comment on column public.legal_source_registry.third_series_authorized is 'Permanece false até prova do contrato directo e autorização explícita do titular do projecto.';
comment on column public.legal_sources.publication_series is 'Série I, II ou III; a III permanece bloqueada por política do projecto.';
