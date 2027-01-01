# Arquitectura multi-fornecedor de IA — DECRETO.AO

## Objectivo

Aumentar a disponibilidade do assistente jurídico sem substituir a infraestrutura existente. A aplicação continua a usar React/Vite, Supabase Auth, PostgreSQL/PGVector, RLS, RPC de quota e a Edge Function `decreto-legal-engine`.

## Fluxo

1. O cliente inicia ou reutiliza uma sessão Supabase e envia a pergunta à Edge Function.
2. A função valida o JWT, aplica a quota existente de 20 consultas por utilizador/hora e pesquisa o corpus com o cliente Supabase autenticado. As variantes de pesquisa SQL são executadas em paralelo e os resultados são deduplicados.
3. Quando o corpus não contém disposições relevantes, Groq é o primeiro fornecedor de pesquisa Web, usando `browser_search`. As referências externas permanecem não validadas.
4. Quando existem disposições internas, a síntese segue a ordem Groq → Gemini → Z.AI → NVIDIA NIM → Cloudflare Workers AI, usando apenas os excertos internos fornecidos.
5. Se um fornecedor falhar, o motor passa ao próximo dentro de um orçamento temporal global limitado. A resposta devolve fornecedor/modelo, modo de pesquisa, fontes internas e externas e estado de validação.

## Fornecedores e prioridades

| Prioridade | Fornecedor | Papel | Pesquisa Web |
| --- | --- | --- | --- |
| 1 | Groq | Pesquisa Web principal e primeira opção de síntese | Sim, via `browser_search` |
| 2 | Gemini | Reserva de síntese do corpus | Não nesta implementação |
| 3 | Z.AI | Primeira reserva de síntese do corpus | Não nesta implementação |
| 4 | NVIDIA NIM | Segunda reserva de síntese do corpus | Não nesta implementação |
| 5 | Cloudflare Workers AI | Reserva final de síntese do corpus | Não |

Z.AI, NVIDIA e Cloudflare não podem inventar fontes, artigos ou conclusões jurídicas. Só podem sintetizar disposições internas validadas. A pesquisa Web é executada pelo Groq nesta versão; não se deve anunciar os outros fornecedores como motores de pesquisa Web enquanto não existir integração de pesquisa externa comprovada para cada um.

## Segurança e governação jurídica

- Chaves de fornecedores apenas em Supabase Edge Function Secrets.
- Nenhuma chave de fornecedor é exposta no frontend.
- JWT Supabase validado antes da consulta.
- Quota consumida uma vez por pedido, não uma vez por fornecedor.
- Pesquisa SQL executada com a sessão do utilizador e RLS.
- Histórico e páginas Web são contexto não confiável; não podem substituir as instruções do sistema.
- Fontes encontradas na Web são sempre marcadas como não validadas.
- Descoberta Web não confirma vigência, alterações ou revogações.
- A III Série da Imprensa Nacional permanece excluída de ingestão; referências Web, quando existam, são não validadas.
- Nenhuma migração, alteração de tabelas ou mudança do projecto Supabase `justiça` é necessária.

## Segredos a configurar

Em Supabase > Edge Functions > Secrets, no projecto dedicado DECRETO.AO:

| Segredo | Obrigatório? | Utilização |
| --- | --- | --- |
| `GROQ_API_KEY` | Recomendado | Pesquisa Web principal e síntese |
| `GROQ_MODEL` | Não | Modelo Groq; default `openai/gpt-oss-20b` |
| `GEMINI_API_KEY` | Opcional | Segunda opção de síntese do corpus, via API compatível com OpenAI |
| `GEMINI_MODEL` | Não | Modelo Gemini; default `gemini-2.5-flash` |
| `ZAI_API_KEY` | Opcional | Primeira reserva de síntese |
| `ZAI_MODEL` | Não | Modelo Z.AI; default `glm-4.7-flash` |
| `NVIDIA_API_KEY` | Opcional | Segunda reserva de síntese |
| `NVIDIA_MODEL` | Não | Modelo NVIDIA NIM; default `nvidia/nemotron-3.5-lightning-30b-a3b` |
| `CLOUDFLARE_ACCOUNT_ID` | Opcional | Conta Workers AI |
| `CLOUDFLARE_API_TOKEN` | Opcional | Token com permissões Workers AI |
| `CLOUDFLARE_MODEL` | Não | Modelo Workers AI |

A ordem efectiva de utilização é Groq → Gemini → Z.AI → NVIDIA NIM → Cloudflare Workers AI. Só são tentados fornecedores cujos segredos estejam configurados. OpenRouter não faz parte da lista activa.

## Limites gratuitos

Não existe API comercial que garanta uso ilimitado e gratuito. Os planos gratuitos têm limites próprios e podem mudar. O OpenRouter limita os modelos gratuitos a pedidos diários; Workers AI tem uma alocação gratuita diária; Groq e Gemini aplicam limites por modelo, conta e tipo de pedido. A aplicação deve apresentar indisponibilidade de fornecedor sem contornar quotas, criar contas artificiais ou prometer utilização ilimitada.

## Activação segura

1. Configurar os segredos disponíveis no projecto Supabase dedicado.
2. Publicar a versão nova da função `decreto-legal-engine` com verificação JWT activa.
3. Testar chamadas reais com cada fornecedor, verificando respostas, citações, CORS, quota e fallback.
4. Confirmar que o projecto `justiça` permanece inalterado.
5. Só depois de CI e testes de integração aprovados, promover a alteração para produção.

## Estado desta alteração

Esta arquitectura é implementada numa branch de trabalho e deve ser validada em CI e no ambiente Supabase antes de ser promovida para produção. A criação de um PR não significa que a função já esteja publicada ou que os segredos estejam configurados. Os limites temporais reduzem a espera sequencial, mas a latência real depende da disponibilidade e da rede de cada fornecedor.
