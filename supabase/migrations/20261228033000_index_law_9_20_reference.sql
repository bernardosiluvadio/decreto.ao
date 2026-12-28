-- Ensure the amendment act is discoverable by its own identifier.
-- The official heading is a search label; the operative legal text remains unchanged.
update public.legal_provisions p
set heading = 'Lei n.º 9/20 — Alteração do n.º 1 do artigo 415.º',
    metadata = p.metadata || jsonb_build_object(
      'search_title', 'Lei n.º 9/20, de 16 de Abril de 2020',
      'search_reference_indexed', true
    )
from public.legal_versions v
join public.legal_acts a on a.id = v.act_id
join public.legal_sources s on s.id = v.source_id
where p.version_id = v.id
  and s.external_reference = 'CMC-DR-I-2020-50-LEI-9-20'
  and a.act_type = 'Lei'
  and a.act_number = '9'
  and a.act_year = 2020
  and p.provision_number = '2';
