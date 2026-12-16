# ADR 0002: TypeScript 6.0.3 em modo estrito

- Status: aprovado pelo product owner (M0)

## Decisão

Usar TypeScript 6.0.3 com `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` e `erasableSyntaxOnly`. Os scripts `.ts` de validação rodam com o suporte nativo do Node 24 a remoção de tipos, por isso os imports usam extensão `.ts` e `import type`.

## Observações

A tag `latest` do npm era 7.0.2 na data da verificação. A versão 6.0.3 foi a resolvida sem conflito de peer dependencies; a causa (peer de `typescript-eslint`) é uma hipótese não confirmada. Reavaliar a migração para 7.x em marco próprio, com aprovação.
