# Novo motor jurídico do decreto.ao

## Projecto

- Repositório: `bernardosiluvadio/decreto.ao`
- Base de dados dedicada: Supabase projecto `weagqvtlkilujvrbnkbd`
- Região: `eu-west-1`
- Função: `decreto-legal-engine`
- URL: `https://weagqvtlkilujvrbnkbd.supabase.co/functions/v1/decreto-legal-engine`

## Arquitectura

A interface React/Vite usa uma chave Supabase publishable e cria uma sessão anónima Supabase Auth no primeiro pedido. A função Edge v11 está activa e exige JWT válido (`verify_jwt=true`); valida a identidade com `createSupabaseContext` do SDK oficial `@supabase/server`. O prompt trata o histórico da conversa e os documentos recuperados como contexto não confiável, impedindo que instruções neles contidas substituam as regras do motor. A quota usa exclusivamente o cliente administrativo interno; a pesquisa usa o cliente da sessão para respeitar as políticas RLS.

A função chama Anthropic Claude apenas quando existem disposições recuperadas e o segredo `ANTHROPIC_API_KEY` está configurado. Nesse caso, envia a pergunta actual, até oito mensagens recentes de histórico e os excertos/documentos recuperados. A interface informa o utilizador deste processamento e recomenda que não introduza dados pessoais ou confidenciais. A resposta inclui referências à fonte documental e às disposições retornadas pelo corpus.

## Modelo de dados

- `legal_sources`: publicações e documentos originais, com estado de validação.
- `legal_acts`: identificação do diploma, número, ano, datas e estado jurídico.
- `legal_versions`: versões e texto integral de cada diploma.
- `legal_provisions`: artigos e unidades normativas, pesquisa textual em português e embedding `vector(1536)`.
- `legal_query_usage`: contagem de pedidos por sessão e hora.

Só são pesquisáveis documentos com `is_public=true`, `validation_status='validated'` na fonte e `is_verified=true` na versão. O estado jurídico (vigente, alterado, revogado, histórico, etc.) é mantido como campo independente.

## Funções SQL

- `search_legal_provisions(text, integer)`: pesquisa textual em português.
- `match_legal_provisions(vector(1536), integer)`: pesquisa semântica, preparada para embeddings de 1536 dimensões.
- `consume_legal_query_quota(integer)`: incrementa atomicamente o contador horário, limitado a 20 consultas por sessão.

A tabela `legal_query_usage` não concede permissões directas de leitura ou escrita aos papéis `anon` e `authenticated`. O RPC `consume_legal_query_quota(uuid, integer)` é `SECURITY INVOKER`, usa `search_path` fixo e só concede `EXECUTE` a `service_role`. A Edge Function valida primeiro o JWT do visitante, extrai o respectivo identificador de `userClaims` e usa `ctx.supabaseAdmin` apenas para efectuar o incremento atómico. A pesquisa documental permanece no cliente autenticado, sob RLS.

## Provedor de inteligência artificial

A síntese e a pesquisa jurídica usam um gateway multi-fornecedor na Edge Function `decreto-legal-engine`, sem alterar o Supabase, as tabelas, o RPC de quota, a autenticação JWT ou as políticas RLS.

Ordem de fallback:
1. **Groq** — fornecedor principal já integrado; utiliza pesquisa Web `browser_search` quando o segredo está configurado.
2. **Google Gemini** — segundo motor de pesquisa Web, através da Interactions API e da ferramenta `google_search`; as citações URL são convertidas em referências externas não validadas.
3. **Cloudflare Workers AI** — fallback de síntese exclusivamente a partir de disposições internas validadas; não executa pesquisa jurídica Web nesta integração.
4. **OpenRouter** — último fallback de síntese exclusivamente a partir de disposições internas validadas; o modelo predefinido é `openrouter/free`.

A pesquisa Web é executada por Groq e Gemini. Cloudflare e OpenRouter nunca são apresentados como motores de pesquisa Web: só podem sintetizar quando existem excertos do corpus interno. Se não houver fontes e os motores de pesquisa falharem, o sistema informa que não conseguiu concluir a pesquisa em vez de inventar uma resposta jurídica.

Cada resposta expõe o fornecedor utilizado (`aiProvider`), o modelo, o modo de pesquisa, o número de fontes internas/externas e o estado de validação. Fontes externas permanecem `not_validated`; a descoberta Web não confirma a vigência do diploma. A III Série da Imprensa Nacional continua excluída de ingestão e pode surgir apenas como referência Web não validada.

A quota continua limitada a 20 consultas por utilizador/hora e é consumida uma única vez por pedido, antes de tentar os fornecedores. A disponibilidade gratuita depende dos limites de cada fornecedor; não existe garantia de utilização ilimitada nem de SLA. Não são enviados segredos para o frontend.

## Variáveis e segredos

Guardar exclusivamente em Supabase > Edge Functions > Secrets:

- `GROQ_API_KEY` — principal motor de pesquisa Web já utilizado.
- `GROQ_MODEL` — opcional; por omissão `openai/gpt-oss-120b`.
- `GEMINI_API_KEY` — segundo motor de pesquisa Web.
- `GEMINI_MODEL` — opcional; por omissão `gemini-3.8-flash`.
- `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN` — necessários em conjunto para síntese a partir do corpus interno.
- `CLOUDFLARE_MODEL` — opcional; por omissão `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.
- `OPENROUTER_API_KEY` — fallback de síntese a partir do corpus interno.
- `OPENROUTER_MODEL` — opcional; por omissão `openrouter/free`.
- `CORS_ALLOWED_ORIGINS` — opcional, mantém-se a configuração já existente.

Não é necessário adicionar variáveis `VITE_*` para os fornecedores de IA. Não colocar chaves no Vercel frontend, no Git, no browser ou em prompts.

## Configuração de autenticação

Activar Anonymous Sign-Ins em Supabase Authentication para que a aplicação possa criar uma sessão anónima. A função valida o JWT antes de aceitar pedidos.

## Estado e limites actuais

- Esquema de base de dados aplicado no projecto dedicado decreto.ao; a ingestão é feita por lotes com referência à fonte e sem publicar documentos não validados.
- Função Edge publicada com verificação JWT activa.
- Interface ligada à nova função.
- O catálogo de fontes públicas está documentado em `docs/CATALOGO-FONTES-JURIDICAS.md`. O âmbito aprovado cobre progressivamente todas as fontes públicas legalmente acessíveis em Angola: órgãos de soberania, administração central e local, tribunais, ministérios, reguladores, institutos e sectores especializados. O inventário actual tem 16 entradas institucionais e não limita a expansão futura. A III Série da Imprensa Nacional fica reservada para integração futura após contrato directo e autorização expressa; até lá não há descoberta paga, descarga ou ingestão. A II Série só é utilizada quando houver cópia pública oficial ou licença válida.
- Estado confirmado na base de dados em 28-12-2026: 16 fontes institucionais registadas, 11 fontes documentais, 14 actos jurídicos, 14 versões e 1.580 artigos/disposições/unidades pesquisáveis. Estes números descrevem o corpus efectivamente carregado, não a cobertura integral de toda a legislação angolana.
- O detalhe das fontes e dos documentos já importados consta em `docs/CATALOGO-FONTES-JURIDICAS.md`.
- A pesquisa textual em português foi testada com resultados. Um filtro de cobertura contextual reduz resultados por mera menção incidental; a pesquisa «registo criminal» não encontrou ainda diploma directamente aplicável no corpus. Os estados jurídicos dos diplomas importados continuam por confirmar até à verificação de alterações e revogações.
- Os embeddings permanecem a zero; a pesquisa semântica exige um modelo real que produza exactamente 1536 dimensões. A tabela `legal_provisions` mantém o campo vectorial preparado, mas não existe uma tabela separada `legal_embeddings` neste esquema. Não gerar vetores fictícios nem reduzir a dimensão. Até ser disponibilizado um executor privado/local ou um fornecedor contratado com condições adequadas de tratamento de dados, a pesquisa textual é a via activa. A pesquisa textual foi verificada directamente na base dedicada: «Lei 14/21 instituições financeiras» devolveu 10 resultados e «benefícios fiscais cooperativas» devolveu 3; «registo criminal» devolveu 0 resultados directamente pertinentes, pelo que esse tema continua por cobrir.
- Não foi alterado o projecto Supabase `justiça`.
- Publicação Vercel: deployment de produção `READY`, associado ao commit de aplicação `25e12bc8972c4bf9c252ab1797c74df1df0586e4`, com alias `decretoao.vercel.app` verificado. Este commit inclui as páginas públicas `public/privacidade.html` e `public/termos.html` e corrige o rótulo dos documentos apresentados pela pesquisa. A política nacional de fontes foi actualizada no catálogo no commit `c54969966ff868dbad6686c9c35055bece0b942b`; a presente actualização documental não altera o código publicado.
- A futura pesquisa semântica exige um modelo de embeddings que produza exactamente 1536 dimensões e um processo de ingestão/revisão separado.


## Documentação pública e governação de fontes (28-12-2026)

- Política de Privacidade: `/privacidade.html` — descreve categorias de dados, sessão anónima, tratamento pela Anthropic quando aplicável, fornecedores e limitações actualmente conhecidas. A identificação legal do responsável, contactos e prazos contratuais de conservação ainda devem ser completados pelo operador antes de considerar a política juridicamente definitiva.
- Termos de Utilização: `/termos.html` — define a natureza independente da ferramenta, cobertura parcial, necessidade de confirmar fontes primárias e limites das respostas automatizadas.
- Âmbito nacional: todas as fontes públicas legalmente acessíveis em Angola, sem lista institucional fechada; a descoberta é ampla, mas a ingestão exige autenticidade, acesso lícito, integridade e validação.
- III Série da Imprensa Nacional: integração futura após contrato directo e autorização expressa. Não pesquisar canais pagos nem ingerir enquanto essa condição não estiver satisfeita.
- Pesquisa semântica: desactivada. O campo `legal_provisions.embedding` foi confirmado como `vector(1536)` e não existem embeddings gerados. A pesquisa textual continua activa.
