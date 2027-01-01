# Validação automática documental — núcleo do motor

## Objectivo

O módulo `supabase/functions/_shared/legal-document-validation.mjs` executa verificações determinísticas e não destrutivas sobre um documento jurídico candidato a integração no corpus do decreto.ao. Foi concebido para reutilizar o registo de fontes já existente em `legal_source_registry` e os metadados do esquema actual, sem criar tabelas ou alterar registos.

## Contrato de execução

Importar `validateLegalDocument` e fornecer:

- `document`: metadados do diploma, URL da fonte e do documento, série, texto extraído e bytes originais do ficheiro (`Uint8Array`). O módulo aceita os nomes em camelCase ou snake_case.
- `sourceRegistry`: registo da fonte oficial, carregado no servidor a partir de `legal_source_registry`. Nunca aceitar este objecto como prova de confiança quando enviado directamente pelo browser.
- `existingDocuments`: registos já existentes usados para detectar duplicação por SHA-256 ou referência externa.

O resultado contém estado, verificações individuais, bloqueios, avisos, hash, referências legislativas encontradas e sinais para revisão humana.

## Estados

| Estado | Significado |
|---|---|
| `VALIDADO_AUTOMATICAMENTE` | Os controlos documentais determinísticos foram concluídos sem bloqueios ou avisos pendentes. |
| `INCONCLUSIVO` | Faltam elementos, a origem ainda exige confirmação ou o hash original não pôde ser confrontado. |
| `REJEITADO` | Existe contradição objectiva, duplicação, domínio de origem não autorizado ou política de exclusão. |
| `APROVADO_JURIDICAMENTE` | Não é produzido por este módulo. É reservado a um revisor humano autorizado. |

## Controlos implementados

1. Presença e formato dos metadados essenciais: tipo, número, ano, título e data de publicação.
2. Correspondência do identificador do diploma entre os metadados e o texto extraído.
3. Verificação HTTPS e correspondência dos domínios da origem e do documento com o domínio canónico ou domínios alternativos registados.
4. Estado oficial, listagem, descoberta, autorização de ingestão e política de acesso da fonte.
5. Bloqueio da III Série sem política `contract_active`, autorização expressa e data de verificação do contrato.
6. Cálculo SHA-256 dos bytes originais e confronto com o hash declarado, quando disponível.
7. Detecção de duplicados por hash ou referência externa.
8. Coerência básica das datas de entrada e fim de vigência.
9. Sinalização de referências a diplomas, alterações, revogações, rectificações, republicações, normas transitórias e cláusulas de entrada em vigor.

As relações jurídicas detectadas no texto são apenas candidatos para revisão. Não são inseridas como relações confirmadas.

## Limites e garantias

- O módulo não escreve na base de dados, não executa migrações, não cria fontes, actos ou versões e não ingere documentos.
- `canIngestAutomatically` permanece sempre `false`; um resultado validado fica elegível para uma etapa de revisão/ingestão controlada, não autoriza uma gravação.
- O estado jurídico do diploma permanece `UNVERIFIED`. A presença de uma cláusula de revogação ou entrada em vigor não prova, por si só, a vigência actual.
- A aprovação jurídica humana nunca é simulada nem atribuída pela IA.
- Quando só existe texto extraído, o hash calculado identifica esse texto e não o PDF original; o resultado fica inconclusivo se for necessária a verificação do ficheiro original.
- A validação da proveniência não equivale à confirmação de vigência, consolidação ou interpretação jurídica definitiva.
- O motor não contorna paywalls nem altera a política de acesso das fontes.

## Próxima etapa de integração

Para disponibilizar a validação no fluxo operacional, uma função de servidor deverá autenticar e autorizar o revisor, carregar a fonte e os registos existentes a partir do Supabase, extrair o texto do ficheiro e fornecer os bytes originais ao módulo. A gravação de fontes/versões, a ingestão e a publicação exigem uma etapa separada, autorização própria e revisão dos resultados. Esta branch contém apenas o núcleo determinístico e os testes; não altera a Edge Function activa, a interface, o esquema Supabase ou a produção.
