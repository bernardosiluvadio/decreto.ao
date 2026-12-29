# Arquitectura multi-fornecedor de IA — DECRETO.AO

## Objectivo

Aumentar a disponibilidade do assistente jurídico sem substituir a infraestrutura existente. A aplicação continua a usar React/Vite, Supabase Auth, PostgreSQL/PGVector, RLS, RPC de quota e a Edge Function `decreto-legal-engine`.

## Fluxo

1. O cliente inicia ou reutiliza uma sessão anónima Supabase e envia a pergunta à Edge Function.
2. A função valida o JWT, aplica a quota existente de 20 consultas por utilizador/hora e pesquisa o corpus com o cliente Supabase autenticado.
3. A pesquisa Web tenta Groq e, se não produzir resposta, Gemini.
4. Se a pesquisa Web falhar, Cloudflare Workers AI e OpenRouter podem sintetizar exclusivamente a partir de disposições internas validadas. Sem fontes internas, não respondem.
5. A resposta devolve fornecedor/modelo, modo de pesquisa, fontes internas e externas e estado de validação.

## Fornecedores e limites de responsabilidade

| Fornecedor | Papel | Pode pesquisar a Web nesta implementação? |
| --- | --- | --- |
| Groq | Principal motor de pesquisa e síntese | Sim, via `browser_search` |
| Gemini | Segundo motor de pesquisa e síntese | Sim, via Google Search grounding |
| Cloudflare Workers AI | Fallback de síntese a partir do corpus | Não |
| OpenRouter | Último fallback de síntese a partir do corpus | Não |

Cloudflare e OpenRouter não podem criar referências, artigos ou conclusões jurídicas sem documentos internos. O fallback não transforma excertos parciais em texto integral.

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
| `GROQ_API_KEY` | Recomendado | Pesquisa Web principal |
| `GROQ_MODEL` | Não | Modelo Groq; default `openai/gpt-oss-120b` |
| `GEMINI_API_KEY` | Recomendado | Pesquisa Web de reserva |
| `GEMINI_MODEL` | Não | Modelo Gemini; default `gemini-3.8-flash` |
| `CLOUDFLARE_ACCOUNT_ID` | Opcional | Conta Workers AI |
| `CLOUDFLARE_API_TOKEN` | Opcional | Token com permissões Workers AI |
| `CLOUDFLARE_MODEL` | Não | Modelo; default `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |
| `OPENROUTER_API_KEY` | Opcional | Fallback de síntese |
| `OPENROUTER_MODEL` | Não | Modelo; default `openrouter/free` |

A ordem implementada é Groq → Gemini → Cloudflare → OpenRouter. Os fornecedores só são tentados quando os respectivos segredos estão configurados.

## Limites gratuitos

Não existe API comercial que garanta uso ilimitado e gratuito. Os planos gratuitos têm limites próprios e podem mudar. O OpenRouter limita os modelos gratuitos a pedidos diários; Workers AI tem uma alocação gratuita diária; Groq e Gemini aplicam limites por modelo, conta e tipo de pedido. A aplicação deve apresentar indisponibilidade de fornecedor sem contornar quotas, criar contas artificiais ou prometer utilização ilimitada.

## Activação segura

1. Configurar os segredos disponíveis no projecto Supabase dedicado.
2. Publicar a versão nova da função `decreto-legal-engine` com verificação JWT activa.
3. Testar chamadas reais com cada fornecedor, verificando respostas, citações, CORS, quota e fallback.
4. Confirmar que o projecto `justiça` permanece inalterado.
5. Só depois de CI e testes de integração aprovados, promover a alteração para produção.

## Estado desta alteração

Esta arquitectura é implementada numa branch de trabalho e deve ser validada em CI e no ambiente Supabase antes de ser promovida para produção. A criação de um PR não significa que a função já esteja publicada ou que os novos segredos já estejam configurados.
