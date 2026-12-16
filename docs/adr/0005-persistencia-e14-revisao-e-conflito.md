# ADR 0005: Estado do exercício E14 na sessão única, com revisão e conflito entre abas

- Status: decisão de implementação do M2, submetida a validação de Felipe Nicácio

## Decisão

- O estado do E14 fica em `session.e14` (campo opcional e aditivo) e a sessão ganha `revision` opcional. O schema da sessão permanece na versão 1; o registro continua único e atômico em IndexedDB (`iso27001-hub`, store `session`, chave `current`).
- `SessionRepository.replace(session, { expectedRevision })` compara a revisão dentro da mesma transação e falha com `StorageError` de código `conflict`. A interface exibe o aviso "Atualizar dados" e não sobrescreve em silêncio (V-E14-14, E14-T23).
- Mutações passam por uma fila serializada (`mutate`) e só confirmam "salvo" depois da gravação.
- Restauração de backup define `revision = max(anterior, importada) + 1`.
- Limite do backup elevado de 1 MiB para 2 MiB, para comportar o estado do E14.
- Evidência removida fica com `status removed` e é descartada quando nenhum exame a referencia. Máximo de 10 exames retidos por linha.

## Pontos para aprovação

Os limites 2 MiB e 10 exames por linha e o descarte de evidências removidas são escolhas de implementação, não definições do Notion.
