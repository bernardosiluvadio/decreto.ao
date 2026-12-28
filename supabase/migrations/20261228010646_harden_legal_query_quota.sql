alter table public.legal_query_usage enable row level security;

drop policy if exists "Users can read own legal query quota" on public.legal_query_usage;
drop policy if exists "Users can insert own legal query quota" on public.legal_query_usage;
drop policy if exists "Users can update own legal query quota" on public.legal_query_usage;

revoke all on table public.legal_query_usage from anon, authenticated;

create or replace function public.consume_legal_query_quota(p_limit integer default 20)
returns boolean
language plpgsql
volatile
security definer
set search_path = pg_catalog, public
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

revoke all on function public.consume_legal_query_quota(integer) from public, anon, authenticated;
grant execute on function public.consume_legal_query_quota(integer) to authenticated;

comment on function public.consume_legal_query_quota(integer) is
  'Conta consultas por utilizador autenticado. SECURITY DEFINER com search_path fixo; sem permissões directas de leitura ou escrita na tabela de quota.';
