# Governação do corpus jurídico

## Objectivo

O decreto.ao mantém separadas três perguntas que nunca devem ser confundidas:

1. **Autenticidade documental:** a cópia corresponde a uma publicação ou fonte institucional oficial?
2. **Validação do conteúdo:** o texto, a numeração, as datas e os artigos foram conferidos?
3. **Estado jurídico:** o diploma está em vigor, foi alterado, parcialmente revogado, revogado, é histórico ou ainda não foi confirmado?

Uma fonte validada não transforma automaticamente o diploma em legislação vigente.

## Ciclo de entrada de um documento

1. Descobrir a referência numa fonte institucional ou publicação oficial.
2. Classificar a autoridade, a série, a política de acesso e a URL canónica.
3. Descarregar apenas quando ingestion_enabled=true e a política permitir.
4. Calcular SHA-256 e preservar o ficheiro original.
5. Extrair texto e metadados sem eliminar páginas, anexos, notas ou rectificações.
6. Conferir o texto extraído com o PDF original, incluindo início e fim, artigos e anexos.
7. Submeter a revisão documental e jurídica; registar revisor, data e evidência.
8. Só depois publicar a fonte, a versão e as disposições.
9. Registar relações entre diplomas e o histórico do estado jurídico, sempre com fonte e excerto probatório.

## Política de acesso

- Diário da República Online — I Série: acesso público gratuito; pode ser ingerida quando a edição e o documento forem identificados.
- Imprensa Nacional — II Série: não ingerir até a condição de acesso e autorização serem verificadas.
- Imprensa Nacional — III Série: excluída pelo titular do projecto; manter bloqueada até contrato directo verificado e autorização expressa.
- Portais de tribunais, reguladores, ministérios e Assembleia Nacional: descoberta pode ser permitida; ingestão depende da política individual da fonte e da validação de direitos e autenticidade.
- Notícias, comunicados e propostas legislativas não são diplomas promulgados. Podem alimentar a monitorização, nunca ser apresentados como texto legal vigente.

## Relações entre diplomas

A tabela legal_act_relations suporta relações como alteração, revogação, rectificação, regulamentação, execução, consolidação, citação e substituição. Cada relação exige fonte documental e excerto probatório. A relação só é pública depois de validada e ligada a uma fonte oficial elegível.

## Histórico do estado jurídico

A tabela legal_act_status_history conserva cada mudança com estado anterior, estado novo, motivo e fonte. Não se deve actualizar o estado de um diploma com base apenas numa notícia, num resultado de pesquisa ou numa inferência da IA.

## Regras para a nova Lei de Identificação Civil e Criminal

A aprovação parlamentar deve ser registada como evento legislativo, não como entrada em vigor. Até ser encontrada a publicação oficial no Diário da República, não criar uma versão promulgada, não marcar o diploma como in_force e não substituir silenciosamente a legislação anterior.

## Embeddings e pesquisa semântica

A dimensão do vector continua a ser vector(1536). Nenhum modelo com outra dimensão pode ser ligado à coluna por truncagem, padding ou conversão silenciosa. Antes de activar pesquisa vectorial, o modelo e a dimensão têm de ser fixados, documentados e testados com um conjunto de avaliação jurídico. A pesquisa textual portuguesa mantém-se como fallback enquanto não existirem embeddings válidos.

## Segurança operacional

- Não guardar segredos no repositório ou em notebooks.
- Não executar ingestões automaticamente durante discovery.
- Não aplicar migrações de ingestão antigas sem comparar os efeitos com o estado real da base de dados.
- Não modificar o projecto Supabase justiça.
- Rever as migrações num branch/PR e validar em ambiente controlado antes de aplicar no projecto weagqvtlkilujvrbnkbd.
