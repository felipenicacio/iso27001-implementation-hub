# ADR 0004: Tokens de design com fonte canônica em JSON

- Status: decisão de implementação, submetida a validação

## Decisão

`design-system/tokens.json` é a fonte dos tokens implementados, transcritos da seção 2 da especificação no Notion. `scripts/build-tokens.mjs` gera `src/styles/tokens.generated.css`; `validate:content` falha se o CSS estiver desatualizado. `tests/unit/tokens.test.ts` recalcula os contrastes e compara com a tabela ratificada. O gerador/CLI do UI UX Pro Max não foi executado.

## Observação

A linha "Selecionado texto/fundo" (5,49 / 6,38) corresponde a texto primário sobre a superfície selecionada.
