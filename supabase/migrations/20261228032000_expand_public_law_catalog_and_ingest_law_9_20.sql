-- Expand the public legal corpus with verified official references.
-- The migration is idempotent: it can be applied after the same rows were
-- registered manually in the production database.
-- Untranscribed acts remain non-public and are not exposed to legal search.

-- Normalize OCR artifacts and retain the official Gazette cross-check for Lei 8/26.
update public.legal_versions
set full_text = replace(
  replace(
    replace(full_text, 'Lei n. <sup>0</sup> 8/26', 'Lei n.º 8/26'),
    'sem-pre', 'sempre'
  ),
  'tercio', 'terceiro'
)
where id = 'b86bd197-a4fd-4c49-be1a-2da407d0dc19';

update public.legal_provisions
set body = replace(replace(body, 'sem-pre', 'sempre'), 'tercio', 'terceiro'),
    metadata = metadata || jsonb_build_object(
      'official_gazette_checked', true,
      'official_gazette_issue', 'I Série n.º 157',
      'official_gazette_pages', '6106-6110',
      'cross_checked_at', '2026-12-28'
    )
where version_id = 'b86bd197-a4fd-4c49-be1a-2da407d0dc19';

update public.legal_sources
set metadata = metadata || jsonb_build_object(
      'official_gazette_crosscheck_url',
        'https://gest.uif.ao/upload_media/upload/noticias/Lei_8_26_19_Agosto_InLawAngola.pdf',
      'official_gazette_crosscheck',
        'Diário da República, I Série n.º 157, de 19 de Agosto de 2026, pp. 6106-6110',
      'hosted_copy_provider', 'ARSEG',
      'official_mirror_provider', 'Unidade de Informação Financeira',
      'official_gazette_checked_at', '2026-12-28',
      'amends_act', 'Lei n.º 5/20, de 27 de Janeiro',
      'amends_articles', jsonb_build_array('3.º', '14.º', '60.º-A', '82.º')
    ),
    validation_notes = concat_ws(' ', validation_notes,
      'Confirmado contra a cópia do Diário da República alojada pela UIF: I Série n.º 157, 19-08-2026, pp. 6106-6110. A Lei altera os artigos 3.º, 14.º, 60.º-A e 82.º da Lei n.º 5/20. As reticências da publicação foram preservadas.')
where external_reference = 'ARSEG-DR-I-157-LEI-8-26';

-- Register the original Lei 5/20. The source is public, but the legal act
-- remains excluded from public search until its complete structured text is ingested.
insert into public.legal_sources
  (source_type, title, issuing_body, source_url, document_url, publication_date,
   validation_status, validation_notes, validated_at, is_public, registry_id,
   publication_series, external_reference, metadata)
select
  'diario_republica',
  'Diário da República — I Série n.º 10, de 27 de Janeiro de 2020 — Lei n.º 5/20',
  'Assembleia Nacional',
  'https://diariodarepublica.gov.ao/',
  'https://anpg.co.ao/wp-content/uploads/2025/09/Lei-n.-5_20.pdf',
  date '2020-01-27',
  'validated',
  'Cópia do Diário da República I Série n.º 10, de 27-01-2020, alojada no portal institucional da ANPG. A Lei n.º 5/20 começa na página impressa 921 e termina na página 951; o artigo 92.º determina a entrada em vigor na data da publicação. A transcrição integral artigo a artigo está pendente e o diploma não é disponibilizado na pesquisa.',
  now(), true, r.id, 'I', 'DR-I-2020-10-LEI-5-20',
  jsonb_build_object(
    'gazette_issue', 10,
    'gazette_pages', '921-951',
    'hosted_copy_provider', 'ANPG',
    'text_extraction_status', 'catalogued_only_pending_full_transcription',
    'amends_act', 'Lei n.º 34/11, de 12 de Dezembro',
    'subsequent_amendments', jsonb_build_array('Lei n.º 11/24, de 4 de Julho', 'Lei n.º 8/26, de 19 de Agosto'),
    'current_consolidation_status', 'not_consolidated'
  )
from public.legal_source_registry r
where r.slug = 'diariodarepublica-i-serie'
  and not exists (
    select 1 from public.legal_sources s
    where s.external_reference = 'DR-I-2020-10-LEI-5-20'
  );

insert into public.legal_acts
  (act_type, act_number, act_year, official_title, legal_status, promulgated_on,
   published_on, effective_from, source_id, is_public, metadata)
select
  'Lei', '5', 2020,
  'Lei n.º 5/20, de 27 de Janeiro — Lei de Prevenção e Combate ao Branqueamento de Capitais, do Financiamento do Terrorismo e da Proliferação de Armas de Destruição em Massa',
  'unverified', date '2019-12-23', date '2020-01-27', date '2020-01-27',
  s.id, false,
  jsonb_build_object(
    'gazette_series', 'I',
    'gazette_issue', 10,
    'gazette_pages', '921-951',
    'repeals_act', 'Lei n.º 34/11, de 12 de Dezembro',
    'subsequent_amendments', jsonb_build_array('Lei n.º 11/24, de 4 de Julho', 'Lei n.º 8/26, de 19 de Agosto'),
    'ingestion_state', 'catalogued_not_searchable_pending_full_transcription'
  )
from public.legal_sources s
where s.external_reference = 'DR-I-2020-10-LEI-5-20'
  and not exists (
    select 1 from public.legal_acts a
    where a.source_id = s.id and a.act_type = 'Lei'
      and a.act_number = '5' and a.act_year = 2020
  );

-- Register Lei 11/24, amendment of Lei 5/20.
insert into public.legal_sources
  (source_type, title, issuing_body, source_url, document_url, publication_date,
   validation_status, validation_notes, validated_at, is_public, registry_id,
   publication_series, external_reference, metadata)
select
  'diario_republica',
  'Diário da República — I Série n.º 126, de 4 de Julho de 2024 — Lei n.º 11/24',
  'Assembleia Nacional',
  'https://diariodarepublica.gov.ao/',
  'https://www.uif.ao/upload_media/upload/documentos/legislacao/Lei%20n.%C2%BA%2011_24%20-%20Altera%20a%20Lei%20n.%C2%BA%205-20_de%20PCBC-FT-PADM.pdf',
  date '2024-07-04',
  'validated',
  'Cópia integral do Diário da República I Série n.º 126, de 04-07-2024, disponibilizada no portal institucional da UIF. A Lei n.º 11/24 está publicada nas páginas 6412-6437, altera 18 artigos e adita 18 artigos à Lei n.º 5/20. A transcrição estruturada integral ainda está pendente; não é disponibilizada na pesquisa.',
  now(), true, r.id, 'I', 'DR-I-2024-126-LEI-11-24',
  jsonb_build_object(
    'gazette_issue', 126,
    'gazette_pages', '6412-6437',
    'hosted_copy_provider', 'Unidade de Informação Financeira',
    'modified_articles', jsonb_build_array(
      '2.º','5.º','9.º','10.º','11.º','16.º','17.º','26.º','30.º',
      '31.º','46.º','50.º','55.º','58.º','61.º','73.º','82.º','88.º'
    ),
    'added_articles', jsonb_build_array(
      '10.º-A','10.º-B','12.º-A','16.º-A','45.º-A','54.º-A',
      '56.º-A','60.º-A','82.º-A','88.º-A','88.º-B','88.º-C',
      '88.º-D','88.º-E','88.º-F','88.º-G','88.º-H','88.º-I'
    ),
    'text_extraction_status', 'catalogued_only_pending_full_structured_transcription',
    'amends_act', 'Lei n.º 5/20, de 27 de Janeiro',
    'entry_into_force_rule', 'na data da publicação'
  )
from public.legal_source_registry r
where r.slug = 'diariodarepublica-i-serie'
  and not exists (
    select 1 from public.legal_sources s
    where s.external_reference = 'DR-I-2024-126-LEI-11-24'
  );

insert into public.legal_acts
  (act_type, act_number, act_year, official_title, legal_status, promulgated_on,
   published_on, effective_from, source_id, is_public, metadata)
select
  'Lei', '11', 2024,
  'Lei n.º 11/24, de 4 de Julho — Altera a Lei n.º 5/20 e adita artigos ao regime de prevenção e combate ao branqueamento de capitais, financiamento do terrorismo e proliferação de armas de destruição em massa',
  'unverified', date '2024-06-25', date '2024-07-04', date '2024-07-04',
  s.id, false,
  jsonb_build_object(
    'gazette_series', 'I',
    'gazette_issue', 126,
    'gazette_pages', '6412-6437',
    'amends_act_type', 'Lei',
    'amends_act_number', '5',
    'amends_act_year', 2020,
    'modified_articles', jsonb_build_array(
      '2.º','5.º','9.º','10.º','11.º','16.º','17.º','26.º','30.º',
      '31.º','46.º','50.º','55.º','58.º','61.º','73.º','82.º','88.º'
    ),
    'added_articles', jsonb_build_array(
      '10.º-A','10.º-B','12.º-A','16.º-A','45.º-A','54.º-A',
      '56.º-A','60.º-A','82.º-A','88.º-A','88.º-B','88.º-C',
      '88.º-D','88.º-E','88.º-F','88.º-G','88.º-H','88.º-I'
    ),
    'ingestion_state', 'catalogued_not_searchable_pending_full_structured_transcription'
  )
from public.legal_sources s
where s.external_reference = 'DR-I-2024-126-LEI-11-24'
  and not exists (
    select 1 from public.legal_acts a
    where a.source_id = s.id and a.act_type = 'Lei'
      and a.act_number = '11' and a.act_year = 2024
  );

-- Register three additional open CMC legal sources. The documents remain staged
-- (non-public in legal search) until complete article-level transcription.
insert into public.legal_sources
  (source_type, title, issuing_body, source_url, document_url, publication_date,
   validation_status, validation_notes, validated_at, is_public, registry_id,
   publication_series, external_reference, metadata)
select
  'diario_republica', d.title, 'Assembleia Nacional', d.source_url, d.document_url,
  d.publication_date, 'validated',
  'Diploma identificado no catálogo oficial da CMC e associado à publicação do Diário da República, I Série. A cópia digital está ligada no portal da CMC; a transcrição estruturada integral ainda não foi concluída, pelo que o diploma fica fora da pesquisa pública.',
  now(), true, r.id, 'I', d.external_reference,
  d.extra || jsonb_build_object(
    'gazette_series', 'I',
    'hosted_copy_provider', 'Comissão do Mercado de Capitais',
    'catalogued_at', '2026-12-28',
    'indexing_state', 'not_searchable_until_full_structured_import'
  )
from public.legal_source_registry r
cross join (values
  (
    'CMC-DR-I-2022-66-LEI-8-22',
    'Diário da República — I Série n.º 66, de 14 de Abril de 2022 — Lei n.º 8/22',
    'https://www.cmc.ao/pt-pt/node/1087',
    'https://www.cmc.ao/sites/default/files/2025-06/Lei%20n.%C2%BA%208_22%2C%20de%2014%20de%20Abril_C%C3%B3digo%20dos%20Benef%C3%ADcios%20Fiscais.pdf',
    date '2022-04-14',
    jsonb_build_object(
      'gazette_issue', 66,
      'gazette_pages', '2734 onwards',
      'entry_into_force_rule', '30 dias após a publicação',
      'text_extraction_status', 'catalogued_only_pending_full_structured_transcription',
      'official_catalogue_description', 'Aprova o Código dos Benefícios Fiscais'
    )
  ),
  (
    'CMC-DR-I-2021-71-LEI-10-21',
    'Diário da República — I Série n.º 71, de 22 de Abril de 2021 — Lei n.º 10/21',
    'https://www.cmc.ao/pt-pt/node/1086',
    'https://www.cmc.ao/sites/default/files/2025-06/Lei%20n.%C2%BA%2010-21%2C%20de%2022%20de%20Abril%20-%20Altera%20e%20republica%20a%20Lei%20n.%C2%BA%2010-18%2C%20de%2026%20de%20Junho%2C%20do%20Investimento%20Privado.pdf',
    date '2021-04-22',
    jsonb_build_object(
      'gazette_issue', 71,
      'amends_act', 'Lei n.º 10/18, de 26 de Junho',
      'changed_articles', jsonb_build_array('2.º','3.º','8.º','10.º','19.º','20.º','27.º','31.º','34.º','38.º','40.º','49.º'),
      'republication', 'Republica a Lei n.º 10/18, de 26 de Junho',
      'text_extraction_status', 'catalogued_only_pending_full_structured_transcription'
    )
  ),
  (
    'CMC-DR-I-2021-91-LEI-14-21',
    'Diário da República — I Série n.º 91, de 19 de Maio de 2021 — Lei n.º 14/21',
    'https://www.cmc.ao/pt-pt/node/1085',
    'https://www.cmc.ao/sites/default/files/2024-08/Lei%20n.%C2%BA%2014_21_1905_Regime%20Geral%20das%20Instituicoes%20Financeiras_17062021.pdf',
    date '2021-05-19',
    jsonb_build_object(
      'gazette_issue', 91,
      'gazette_pages', '2912-3043',
      'entry_into_force_rule', 'na data da publicação',
      'repeals', 'Lei n.º 12/15, de 17 de Junho',
      'text_extraction_status', 'catalogued_only_pending_full_structured_transcription'
    )
  )
) as d(external_reference,title,source_url,document_url,publication_date,extra)
where r.slug = 'cmc-legislacao'
  and not exists (
    select 1 from public.legal_sources s
    where s.external_reference = d.external_reference
  );

insert into public.legal_acts
  (act_type, act_number, act_year, official_title, legal_status, promulgated_on,
   published_on, effective_from, source_id, is_public, metadata)
select d.act_type, d.act_number, d.act_year, d.official_title, 'unverified',
       d.promulgated_on, d.publication_date, d.effective_from, s.id, false,
       d.extra || jsonb_build_object(
         'gazette_series', 'I',
         'ingestion_state', 'catalogued_not_searchable_pending_full_structured_transcription',
         'status_review', 'pending'
       )
from (
  values
    ('CMC-DR-I-2022-66-LEI-8-22','Lei','8',2022,
     'Lei n.º 8/22, de 14 de Abril — Aprova o Código dos Benefícios Fiscais',
     date '2022-03-28',null::date,date '2022-04-14',
     jsonb_build_object('gazette_issue',66,'entry_into_force_rule','30 dias após a publicação')),
    ('CMC-DR-I-2021-71-LEI-10-21','Lei','10',2021,
     'Lei n.º 10/21, de 22 de Abril — Altera e republica a Lei n.º 10/18, de 26 de Junho — Lei do Investimento Privado',
     date '2021-04-07',date '2021-04-22',date '2021-04-22',
     jsonb_build_object('gazette_issue',71,'amends_act','Lei n.º 10/18, de 26 de Junho')),
    ('CMC-DR-I-2021-91-LEI-14-21','Lei','14',2021,
     'Lei n.º 14/21, de 19 de Maio — Aprova o Regime Geral das Instituições Financeiras',
     date '2021-04-21',date '2021-05-19',date '2021-05-19',
     jsonb_build_object('gazette_issue',91,'repeals_act','Lei n.º 12/15, de 17 de Junho'))
) as d(external_reference,act_type,act_number,act_year,official_title,promulgated_on,effective_from,publication_date,extra)
join public.legal_sources s on s.external_reference = d.external_reference
where not exists (
  select 1 from public.legal_acts a
  where a.source_id = s.id and a.act_type = d.act_type
    and a.act_number = d.act_number and a.act_year = d.act_year
);

-- Import the four operative articles of Lei 9/20 as an individually searchable amendment.
insert into public.legal_sources
  (source_type, title, issuing_body, source_url, document_url, publication_date,
   validation_status, validation_notes, validated_at, is_public, registry_id,
   publication_series, external_reference, metadata)
select
  'diario_republica',
  'Diário da República — I Série n.º 50, de 16 de Abril de 2020 — Lei n.º 9/20',
  'Assembleia Nacional',
  'https://www.cmc.ao/pt-pt/diplomas-legais',
  'https://www.cmc.ao/sites/default/files/2024-08/Lei%20n.%C2%BA%209-20_1604_Altera%20o%20artigo%20415.%C2%BA%20do%20C%C3%B3digo%20dos%20Valores%20Mobili%C3%A1rios.pdf',
  date '2020-04-16', 'validated',
  'Cópia pública disponibilizada no portal oficial da CMC. O documento identifica o Diário da República I Série n.º 50, de 16-04-2020. O texto operativo da Lei n.º 9/20 (artigos 1.º a 4.º) foi conferido; a vigência consolidada do Código dos Valores Mobiliários permanece por reconciliar.',
  now(), true, r.id, 'I', 'CMC-DR-I-2020-50-LEI-9-20',
  jsonb_build_object(
    'gazette_issue', 50,
    'gazette_year', 2020,
    'document_type', 'law',
    'amends_act', 'Lei n.º 22/15, de 31 de Agosto',
    'amends_provision', 'artigo 415.º, n.º 1',
    'legal_status_review', 'pending'
  )
from public.legal_source_registry r
where r.slug = 'cmc-legislacao'
  and not exists (
    select 1 from public.legal_sources s
    where s.external_reference = 'CMC-DR-I-2020-50-LEI-9-20'
  );

insert into public.legal_acts
  (act_type, act_number, act_year, official_title, legal_status, promulgated_on,
   published_on, effective_from, source_id, is_public, metadata)
select
  'Lei','9',2020,
  'Lei n.º 9/20, de 16 de Abril — Altera o n.º 1 do artigo 415.º do Código dos Valores Mobiliários',
  'unverified',date '2020-03-20',date '2020-04-16',date '2020-04-16',
  s.id,true,
  jsonb_build_object(
    'amends_act_type','Lei','amends_act_number','22','amends_act_year',2015,
    'amends_provision','artigo 415.º, n.º 1',
    'gazette_series','I','gazette_issue',50,
    'legal_status_review','pending'
  )
from public.legal_sources s
where s.external_reference = 'CMC-DR-I-2020-50-LEI-9-20'
  and not exists (
    select 1 from public.legal_acts a
    where a.source_id = s.id and a.act_type = 'Lei'
      and a.act_number = '9' and a.act_year = 2020
  );

insert into public.legal_versions
  (act_id, source_id, version_label, version_number, published_at, effective_from,
   is_consolidated, is_verified, is_public, full_text)
select
  a.id,s.id,'original',1,date '2020-04-16',date '2020-04-16',
  false,true,true,
  $law$
ASSEMBLEIA NACIONAL
LEI N.º 9/20
DE 16 DE ABRIL

A aplicação concreta dos valores das multas previstos no n.º 1 do artigo 415.º do Código dos Valores Mobiliários, aprovado pela Lei n.º 22/15, de 31 de Agosto, tem suscitado constrangimentos no âmbito do exercício dos poderes de supervisão pela Comissão do Mercado de Capitais, enquanto organismo de supervisão do mercado de valores mobiliários e instrumentos derivados.

Face ao estágio de desenvolvimento do mercado e ao ambiente macroeconómico, em que as instituições nele intervenientes ainda não atingiram maturidade, solidez e robustez financeira suficientes para suportar os encargos das multas, tornou-se necessária a alteração do n.º 1 do artigo 415.º.

A Assembleia Nacional aprova, nos termos constitucionais, a seguinte Lei:

ARTIGO 1.º
(Objecto)
O presente Diploma tem como objecto a alteração do n.º 1 do artigo 415.º do Código dos Valores Mobiliários, aprovado pela Lei n.º 22/15, de 31 de Agosto.

ARTIGO 2.º
(Alteração do n.º 1 do artigo 415.º)
É alterado o n.º 1 do artigo 415.º do Código dos Valores Mobiliários, passando a ter a seguinte redacção:

ARTIGO 415.º
[...]
1. [...]:
a) Entre Kz: 10 560 001,00 e Kz: 392 480 000,00, quando as transgressões sejam qualificadas como muito graves;
b) Entre Kz: 3 520 001,00 e Kz: 10 560 000,00, quando as transgressões sejam qualificadas como graves;
c) Entre Kz: 352 000,00 e Kz: 3 520 000,00, quando as transgressões sejam qualificadas como menos graves;
d) Os valores constantes das alíneas anteriores são fixados em razão de limites concretos, de modo a prevenir decisões de livre arbítrio.
2. [...]. 3. [...]. 4. [...]. 5. [...]. 6. [...].

ARTIGO 3.º
(Dúvidas e omissões)
As dúvidas e as omissões resultantes da interpretação e da aplicação da presente Lei são resolvidas pela Assembleia Nacional.

ARTIGO 4.º
(Entrada em vigor)
A presente Lei entra em vigor à data da sua publicação.

Vista e aprovada pela Assembleia Nacional, em Luanda, aos 23 de Janeiro de 2020.
O Presidente da Assembleia Nacional, Fernando da Piedade Dias dos Santos.
Promulgada aos 20 de Março de 2020.
O Presidente da República, João Manuel Gonçalves Lourenço.
$law$
from public.legal_sources s
join public.legal_acts a on a.source_id=s.id
where s.external_reference='CMC-DR-I-2020-50-LEI-9-20'
  and a.act_type='Lei' and a.act_number='9' and a.act_year=2020
  and not exists (
    select 1 from public.legal_versions v
    where v.act_id=a.id and v.source_id=s.id and v.version_label='original'
  );

insert into public.legal_provisions
  (version_id, provision_type, provision_number, heading, body, ordinal, is_public, metadata)
select
  v.id,'article',p.provision_number,p.heading,p.body,p.ordinal,true,
  jsonb_build_object(
    'source_checked',true,
    'text_scope','operative_article',
    'amends_act','Lei n.º 22/15',
    'amends_article','415.º'
  )
from public.legal_sources s
join public.legal_acts a on a.source_id=s.id
join public.legal_versions v on v.act_id=a.id and v.source_id=s.id
cross join (values
  ('1','Objecto',
   'O presente Diploma tem como objecto a alteração do n.º 1 do artigo 415.º do Código dos Valores Mobiliários, aprovado pela Lei n.º 22/15, de 31 de Agosto.',1),
  ('2','Alteração do n.º 1 do artigo 415.º',
   'É alterado o n.º 1 do artigo 415.º do Código dos Valores Mobiliários, passando a ter a seguinte redacção: ARTIGO 415.º — 1: a) Entre Kz: 10 560 001,00 e Kz: 392 480 000,00, quando as transgressões sejam qualificadas como muito graves; b) Entre Kz: 3 520 001,00 e Kz: 10 560 000,00, quando as transgressões sejam qualificadas como graves; c) Entre Kz: 352 000,00 e Kz: 3 520 000,00, quando as transgressões sejam qualificadas como menos graves; d) Os valores constantes das alíneas anteriores são fixados em razão de limites concretos, de modo a prevenir decisões de livre arbítrio. Os restantes números do artigo 415.º mantêm a redacção anterior.',2),
  ('3','Dúvidas e omissões',
   'As dúvidas e as omissões resultantes da interpretação e da aplicação da presente Lei são resolvidas pela Assembleia Nacional.',3),
  ('4','Entrada em vigor',
   'A presente Lei entra em vigor à data da sua publicação.',4)
) as p(provision_number,heading,body,ordinal)
where s.external_reference='CMC-DR-I-2020-50-LEI-9-20'
  and a.act_type='Lei' and a.act_number='9' and a.act_year=2020
  and v.version_label='original'
  and not exists (
    select 1 from public.legal_provisions existing
    where existing.version_id=v.id
      and existing.provision_type='article'
      and existing.provision_number=p.provision_number
  );
