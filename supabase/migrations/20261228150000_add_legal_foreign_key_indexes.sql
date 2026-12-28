-- Cover foreign keys reported by the Supabase performance advisor.
-- These indexes improve joins and parent/source lookups as the corpus grows.
create index if not exists legal_acts_source_id_idx
  on public.legal_acts (source_id);

create index if not exists legal_versions_source_id_idx
  on public.legal_versions (source_id);

create index if not exists legal_provisions_parent_id_idx
  on public.legal_provisions (parent_id);
