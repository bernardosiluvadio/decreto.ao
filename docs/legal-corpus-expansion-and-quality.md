# Plano de expansão e qualidade do corpus jurídico — DECRETO.AO

## Princípios obrigatórios
1. A publicação no Diário da República é a evidência primária de publicação oficial.
2. Uma cópia institucional pode apoiar a descoberta e a leitura, mas não substitui a confirmação da publicação e da vigência.
3. Separar sempre estado documental da fonte, estado jurídico do diploma e estado da versão.
4. Não inferir revogação, alteração, repristinação ou entrada em vigor por semelhança textual.
5. Cada documento deve conservar URL, data de consulta, série, número/edição, SHA-256, texto original e prova da validação.
6. A III Série da Imprensa Nacional está expressamente excluída. A II Série só pode ser usada quando a cópia concreta for pública e a autorização de reutilização estiver clara.

## Fontes prioritárias
- Diário da República Online — I Série: publicação oficial, consulta pública gratuita; prioridade máxima para ingestão.
- Assembleia Nacional / Biblioteca Digital: cópias institucionais para descoberta e cruzamento, com confirmação da publicação oficial.
- Tribunal Constitucional: legislação institucional e acórdãos publicados.
- Tribunal Supremo: legislação e jurisprudência publicadas.
- MAPTSS: legislação laboral, cruzada com o Diário da República.
- CMC, ARSEG, INACOM: diplomas e regulamentos sectoriais publicados nos respectivos portais, com verificação da publicação original.
- BNA, MINJUSDH e SIC: descoberta apenas enquanto a rota documental e as condições de acesso não estiverem verificadas.

## Cobertura jurídica a expandir
1. Constitucional e organização do Estado.
2. Civil, pessoas, família, sucessões e registo civil.
3. Identificação civil e criminal, protecção de dados e documentos de identificação.
4. Penal e processo penal.
5. Trabalho, segurança social e função pública.
6. Administrativo, procedimento administrativo e contencioso.
7. Fiscal, tributário, aduaneiro e benefícios fiscais.
8. Comercial, sociedades, investimento privado e insolvência.
9. Financeiro, banca, seguros e mercado de capitais.
10. Terra, propriedade, registo predial e urbanismo.
11. Contratação pública e contratação administrativa.
12. Ambiente, energia, petróleo, minas e recursos naturais.
13. Telecomunicações, comunicações electrónicas e tecnologias.
14. Migração, estrangeiros e nacionalidade.
15. Educação, saúde, transportes e outros sectores regulados.

## Pipeline de ingestão
1. Descobrir edição/documento apenas em fontes com descoberta autorizada.
2. Classificar instituição, autoridade, série, edição, URL canónico e política de acesso.
3. Descarregar apenas documentos cuja reutilização esteja autorizada.
4. Guardar original imutável e calcular SHA-256.
5. Extrair texto com OCR quando necessário; preservar páginas e coordenadas de origem.
6. Extrair diplomas, artigos, números, alíneas e anexos sem alterar a redacção.
7. Validar título, número, ano, publicação, versão e excertos contra o original.
8. Registar relações apenas quando exista evidência textual explícita (altera, revoga, adita, republica, rectifica).
9. Submeter o estado jurídico a revisão humana; não o deduzir automaticamente.
10. Gerar embeddings de 1536 dimensões em lotes, mantendo modelo e versão identificados.
11. Executar testes de pesquisa lexical e semântica por ramo jurídico.
12. Publicar apenas registos aprovados e auditáveis.

## Backfill sem perda de dimensão
- Alvo: vector(1536), sem redução silenciosa.
- Fila: public.legal_embedding_backfill_queue.
- Cada lote deve guardar modelo, versão do modelo, dimensão, data, hash do conteúdo e resultado.
- Rejeitar embeddings com dimensão diferente de 1536.
- Não gerar embeddings de fontes não validadas nem de documentos excluídos.

## Critérios de aceitação
- 100% dos diplomas públicos ligados a uma fonte e hash verificáveis.
- 100% dos artigos pesquisáveis com identificador e posição documental.
- Estado jurídico nunca apresentado como confirmado sem evidência.
- Relações entre diplomas acompanhadas de excerto e fonte.
- Embeddings apenas quando dimensão = 1536 e hash do conteúdo coincide.
- Recall@5, Recall@10 e MRR medidos num conjunto de perguntas jurídicas angolanas.
- Testes de regressão para perguntas abertas, sinónimos, números de diplomas e temas transversais.
