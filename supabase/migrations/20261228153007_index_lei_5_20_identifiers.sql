-- Include the act identifier in every original Lei 5/20 heading so title-based search can find it.
update public.legal_provisions p
set heading='Lei n.º 5/20 — '||coalesce(p.heading,''),
    metadata=p.metadata||jsonb_build_object('search_title','Lei n.º 5/20, de 27 de Janeiro')
from public.legal_versions v
join public.legal_acts a on a.id=v.act_id
join public.legal_sources s on s.id=v.source_id
where p.version_id=v.id
  and s.external_reference='DR-I-2020-10-LEI-5-20'
  and a.act_type='Lei' and a.act_number='5' and a.act_year=2020
  and p.heading not like 'Lei n.º 5/20 — %';

update public.legal_versions v
set full_text=concat_ws(E'\n\n',(
  select string_agg(coalesce(p.heading,'')||E'\n'||coalesce(p.body,''),E'\n\n' order by p.ordinal)
  from public.legal_provisions p where p.version_id=v.id
))
from public.legal_sources s join public.legal_acts a on a.source_id=s.id
where v.source_id=s.id and v.act_id=a.id
  and s.external_reference='DR-I-2020-10-LEI-5-20'
  and a.act_type='Lei' and a.act_number='5' and a.act_year=2020
  and v.version_label='original';
