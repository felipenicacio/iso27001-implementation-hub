# ISO 27001 Implementation Hub

Plataforma web educacional para aprender, implementar e simular o processo de certificação ISO/IEC 27001:2022. Fonte oficial das definições: Notion do projeto. Este repositório contém apenas a implementação.

Estado: marco M1 (fundação técnica) em revisão. Conteúdos metodológicos ainda não estão publicados; os ambientes mostram estados vazios reais. O Hub não emite certificação acreditada e não reproduz o texto das normas ISO.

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

- `src/domain`: schemas Zod e regras do catálogo e da sessão (sem React nem navegador).
- `src/application`: portas, backup versionado, busca.
- `src/infrastructure`: IndexedDB (`iso27001-hub`) e localStorage (`iso27001-hub:preferences`).
- `src/app`, `src/components`, `src/features`: UI.
- `content/metadata`: catálogo editorial. `design-system`: tokens e documentação.
- `docs/adr`: decisões de implementação. `docs/evidence`: capturas de tela do M1.

## Dados locais

Tudo fica no navegador. Em GitHub Pages a origem é compartilhada com outros projetos do mesmo usuário, então o namespace evita colisões, mas não garante confidencialidade. Há contratos de exportação e importação (JSON versionado, limite de 1 MB, restauração com rollback), ainda sem interface.

## Licença

Código sob MIT (`LICENSE`). Conteúdo educacional autoral não é coberto pela MIT (`NOTICE.md`).
