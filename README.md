# ISO 27001 Implementation Hub

Plataforma web educacional para aprender, implementar e simular o processo de certificação ISO/IEC 27001:2022. Fonte oficial das definições: Notion do projeto. Este repositório contém apenas a implementação.

Estado: M1 aceito e publicado. Esta branch (`feat/m2-e14-soa`) contém o M2, recorte único do exercício integrado E14 (Declaração de Aplicabilidade), em revisão e não publicado. Os seis ambientes funcionam apenas para o E14; as demais etapas aparecem como "Ainda não disponível". Não há login, IA ativa nem avaliação formal; todos os dados são fictícios. O Hub não emite certificação acreditada e não reproduz o texto das normas ISO.

## Requisitos

Node 24 LTS e npm 10 ou superior (`.nvmrc`, `engine-strict`).

## Comandos

| Comando                                       | Função                                                                                                          |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm ci`                                      | instalação limpa                                                                                                |
| `npm run dev`                                 | servidor de desenvolvimento                                                                                     |
| `npm run lint` / `format:check` / `typecheck` | qualidade estática                                                                                              |
| `npm run validate:content`                    | valida o catálogo e a consistência dos tokens                                                                   |
| `npm run test`                                | testes unitários e de componente (Vitest)                                                                       |
| `npm run build` / `preview`                   | build e pré-visualização (porta 4173)                                                                           |
| `npm run test:e2e`                            | Playwright com axe (`PLAYWRIGHT_CHROME_PATH` aponta um Chrome local se o download do Chromium não for possível) |

## Estrutura

- `src/domain`: schemas Zod, regras do catálogo, da sessão e do E14 (`src/domain/e14`) (sem React nem navegador).
- `src/application`: portas, backup versionado, busca.
- `src/infrastructure`: IndexedDB (`iso27001-hub`) e localStorage (`iso27001-hub:preferences`).
- `src/app`, `src/components`, `src/features`: UI.
- `content/metadata`: catálogo editorial. `design-system`: tokens e documentação.
- `docs/adr`: decisões de implementação. `docs/evidence/m2`: capturas do M2 (`CAPTURE=1 npx playwright test tests/e2e/capture.spec.ts --project=desktop`). `docs/m2-matriz-aceite.md`: matriz dos 17 critérios, testes e limitações.

## Dados locais

Tudo fica no navegador. Em GitHub Pages a origem é compartilhada com outros projetos do mesmo usuário, então o namespace evita colisões, mas não garante confidencialidade. Em Preferências há exportação e restauração de backup (JSON versionado, limite de 2 MiB, revisão antes de restaurar, estado anterior preservado em caso de erro). Alterações feitas em outra aba são detectadas por revisão e pedem atualização, sem sobrescrever em silêncio.

## Licença

Código sob MIT (`LICENSE`). Conteúdo educacional autoral não é coberto pela MIT (`NOTICE.md`).

## Verificação do M2

Veja `docs/m2-matriz-aceite.md` e as decisões em `docs/adr/0005` a `0007`. Itens manuais de acessibilidade, desempenho (LCP/CLS) e a sessão observacional constam como não avaliados.
