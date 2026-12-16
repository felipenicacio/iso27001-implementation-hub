# ADR 0001: Runtime Node.js 24 LTS

- Status: aprovado pelo product owner (M0)
- Fonte oficial das definições: Notion. Este ADR registra apenas a decisão de implementação.

## Contexto

O Notion ratifica Node 24 LTS como runtime. O ambiente de desenvolvimento usado na verificação tinha Node 22 por padrão.

## Decisão

- `engines`: `node >=24 <25`, `npm >=10`; `.npmrc` com `engine-strict=true`; `.nvmrc` com `24`.
- CI usa `actions/setup-node` com `node-version: 24`.

## Evidência

`npm ci` sob Node 24.24.0 conclui com sucesso; sob Node 22.23.5 falha com `notsup Required: >=24 <25`, como esperado.

## Consequências

Contribuidores precisam de Node 24. Nenhum pacote da árvore resolvida declara `engines.node` incompatível com 24.
