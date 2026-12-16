# ADR 0007: Tabelas empilhadas em largura estreita e aviso de alterações não salvas

- Status: decisão de implementação do M2, submetida a validação

## Decisão

- Tabelas de conteúdo usam papéis ARIA de tabela e viram registros empilhados com rótulos abaixo de 768 px (DS-22), em vez de rolagem horizontal. Isso eliminou as violações axe `scrollable-region-focusable` e o estouro horizontal em 320 px.
- Formulários mostram "Alterações ainda não salvas." e registram `beforeunload` enquanto houver diferença para o último estado salvo. A navegação interna mantém o rascunho do formulário e o aviso (WF-08 pede alerta ao abandonar; um diálogo de bloqueio em navegação interna não foi implementado).
- A ficha E14 exibe "Verificar e concluir exercício" sempre ativo; com pendências, lista o motivo de cada critério em vez de manter um botão inerte (seção 4 do DS).
