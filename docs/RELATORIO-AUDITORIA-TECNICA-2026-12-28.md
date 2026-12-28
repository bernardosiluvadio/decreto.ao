# Relatório de auditoria técnica — 28-12-2026

## Âmbito

Auditoria read-only e correcções de baixo risco no projecto Supabase dedicado `decreto.ao` (`weagqvtlkilujvrbnkbd`). O projecto Supabase `justiça` não foi consultado nem alterado.

## Estado confirmado

- Projecto Supabase: `ACTIVE_HEALTHY`, PostgreSQL 17.12, região `eu-west-1`.
- Edge Function `decreto-legal-engine`: `ACTIVE`, versão 11, `verify_jwt=true`.
- Tabelas: 16 fontes institucionais, 11 fontes documentais, 14 actos, 14 versões e 1.580 disposições.
- Todas as 11 fontes documentais registadas estão classificadas na I Série. Não há fontes da II ou III Série no corpus.
- A política de exclusão da III Série permanece efectiva: zero registos com autorização, ingestão ou contrato activo.
- `legal_provisions.embedding` é `vector(1536)`; existem zero embeddings e zero dimensões inválidas.
- A pesquisa textual está activa: consultas de teste «lei», «seguro», «mercado de capitais», «trabalho» e «lei 5/20» devolveram resultados. «Registo criminal», «registo de nascimento», «direito laboral» e «Constituição da República de Angola» não devolveram resultados directamente pertinentes na verificação executada.
- Os 14 actos mantêm `legal_status='unverified'`. A verificação da proveniência de um documento não equivale a uma conclusão jurídica sobre a sua vigência.
- Foram encontrados 28 registos de disposições com marcadores de omissão (`[...]` ou equivalente) e quatro versões com marcadores de omissão no texto integral. Estes casos precisam de revisão documental antes de qualquer afirmação de transcrição integral.

## Correcção de desempenho aplicada

O advisor identificou três chaves estrangeiras sem índices de cobertura. Foram criados e verificados:

- `legal_acts_source_id_idx` em `legal_acts(source_id)`;
- `legal_versions_source_id_idx` em `legal_versions(source_id)`;
- `legal_provisions_parent_id_idx` em `legal_provisions(parent_id)`.

A migração correspondente está versionada em `supabase/migrations/20261228150000_add_legal_foreign_key_indexes.sql` e foi aplicada ao projecto dedicado. Após a aplicação, o advisor deixou de reportar chaves estrangeiras sem índice.

## Segurança e permissões

- RLS está activa nas tabelas do corpus.
- `legal_query_usage` não tem política RLS explícita, intencionalmente: os papéis `anon` e `authenticated` não têm permissões directas de SELECT/INSERT; `service_role` tem as permissões necessárias à função de quota. Não foi criada uma política pública.
- O advisor de segurança reporta a protecção contra palavras-passe comprometidas desactivada em Supabase Auth. A configuração tem de ser activada no painel de autenticação pelo administrador; não foi alterada por esta auditoria.
- Não foi realizado um teste autenticado ponta-a-ponta da chamada Anthropic nesta sessão. A função mantém a chamada condicionada à existência de resultados e do segredo `ANTHROPIC_API_KEY`.

## Limites que permanecem

1. Pesquisa semântica desactivada até existir um gerador de embeddings aprovado, privado/local ou contratado, com dimensão exacta 1536.
2. Ingestão progressiva de diplomas integrais e revisão das omissões identificadas.
3. Revisão jurídica de alterações, rectificações, revogações e vigência dos 14 actos.
4. Cobertura do Registo Criminal, Registo Civil, Código Penal, Código do Processo Penal e demais áreas ainda ausentes.
5. Activar a protecção contra palavras-passe comprometidas no Supabase Auth.
6. Completar a identificação legal do responsável pelo tratamento e os contactos oficiais nos Termos e na Política de Privacidade.

A III Série da Imprensa Nacional permanece bloqueada até contrato directo e autorização expressa. A II Série só poderá ser utilizada quando existir cópia pública oficial ou licença válida. Não foram feitas ingestões nesta auditoria.
