alter function public.consume_legal_query_quota(integer) volatile;

comment on function public.consume_legal_query_quota(integer) is
  'Quota de consultas por utilizador autenticado; função VOLATILE, SECURITY INVOKER e protegida por RLS.';
