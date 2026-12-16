# M2: matriz de aceite do recorte E14

Commit de código avaliado: `c5d74d47fcf398dae7bae4a6cc8538794465e1ea` (branch `feat/m2-e14-soa`, criada a partir de `main` em fe2a422). Este documento e o README foram adicionados depois, sem alterar código.
Ambiente: Linux, Node 24 LTS, Chrome local (`PLAYWRIGHT_CHROME_PATH=/usr/bin/google-chrome`), porque o download do Chromium do Playwright é bloqueado no ambiente de execução. A CI instala o Chromium normalmente.
Classificação segue a seção 7 do registro de aceite: Conforme, Não conforme, Não avaliado. Esta matriz é uma autoavaliação de implementação; a decisão de aceite é de Felipe Nicácio.

## Execução dos comandos

| Comando                    | Resultado                                                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`             | sem erros                                                                                                               |
| `npm run format:check`     | aprovado                                                                                                                |
| `npm run typecheck`        | aprovado                                                                                                                |
| `npm run validate:content` | catálogo 0.2.0-m2 válido; conteúdo E14 v0.1 (5 seções AC-14, 3 fichas, 3 fragmentos, 6 evidências); tokens consistentes |
| `npm run test`             | 9 arquivos, 135 testes aprovados                                                                                        |
| `npm run build`            | concluído; JS 498,9 kB (gzip 149 kB), CSS 21,5 kB (gzip 5,5 kB), 7 fontes woff2 locais                                  |
| `npm run test:e2e`         | 4 projetos (desktop, tablet 1024, mobile 390, reflow 320): 203 aprovados, 0 falhas, 233 ignorados                       |

Os 233 testes ignorados são: capturas (`capture.spec.ts`, só com `CAPTURE=1`, executadas à parte: 56 aprovadas) e fluxos que rodam somente no viewport desktop por declaração no próprio teste (`test.skip` com justificativa).
`npm audit --omit=dev`: 0 vulnerabilidades. Nenhuma dependência nova em relação à main (`package.json` e `package-lock.json` inalterados).

## Matriz dos 17 critérios

| ID    | Estado       | Testes e evidência                                                                                                                                                                                                                                                                                                                     |
| ----- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M2-01 | Conforme     | `e14.app.test.tsx`, `e14.spec.ts` (seis fases, ficha E14, E13 informativa, etapas planejadas "Ainda não disponível"); capturas `inicio-*`, `e14-ficha-*`                                                                                                                                                                               |
| M2-02 | Conforme     | E14-T01 a T03 (`e14.app.test.tsx`, `search.test.ts`, e2e de navegação); AC-14, 6.1.3, A.5.15, A.7.11 por relações e busca; termo inexistente testado. Revisão editorial do conteúdo: não avaliada (cabe ao ChatGPT/Felipe)                                                                                                             |
| M2-03 | Conforme     | E14-T04 a T14 (`e14.domain.test.ts`, `e14.app.test.tsx`, e2e do fluxo completo); capturas `lab14-*`                                                                                                                                                                                                                                    |
| M2-04 | Conforme     | E14-T15; BIB-14-01 textual, sem download; capturas não incluem a biblioteca (axe e overflow cobrem a rota)                                                                                                                                                                                                                             |
| M2-05 | Conforme     | E14-T16 e T17; capturas `aud14-linha-*`; nenhuma NC nem decisão de certificação                                                                                                                                                                                                                                                        |
| M2-06 | Conforme     | T02, T05, T09, T16 a T19; progresso só "0 de 1"/"1 de 1"; E14 integral e G3 "não avaliado neste protótipo"                                                                                                                                                                                                                             |
| M2-07 | Conforme     | T04, T18 a T20; invalidação seletiva, histórico e verificação de integridade (`checkE14Integrity`)                                                                                                                                                                                                                                     |
| M2-08 | Conforme     | T21 e T22 (unitário e e2e com arquivo inválido); estado anterior preservado                                                                                                                                                                                                                                                            |
| M2-09 | Conforme     | T23: tema persistido, reinício com confirmação, falha de gravação simulada, conflito entre duas abas (e2e)                                                                                                                                                                                                                             |
| M2-10 | Parcial      | axe sem violações em 16 rotas x 2 temas x 4 viewports; fluxo por teclado coberto pelos testes de componente e e2e. **Leitor de tela, DS-A02/A03 manuais e prefers-reduced-motion manual: não avaliados**                                                                                                                               |
| M2-11 | Parcial      | 320, 375, 768, 1024 e 1440 px nos dois temas, sem estouro horizontal (e2e) e capturas em `docs/evidence/m2`. **Zoom de 400% e revisão manual de textos longos: não avaliados**                                                                                                                                                         |
| M2-12 | Conforme     | T03 e T24, estados vazio e de erro, deep links; nenhum link ou botão para recurso inexistente                                                                                                                                                                                                                                          |
| M2-13 | Não avaliado | Exige revisão visual e sessão observacional com Felipe (DS-A15). Não realizada                                                                                                                                                                                                                                                         |
| M2-14 | Parcial      | Todos os 24 E14-T têm teste executado (ver abaixo). DS-A não manuais cobertos por axe e e2e. **UX-A01 a A12 e critérios RN/MD/EF: não verificados integralmente**, porque as páginas de RN, MD, EF e Arquitetura de Informação não foram consultadas (ver limitações). Regressão M1 executada: `shell.spec.ts` aprovado nos 4 projetos |
| M2-15 | Parcial      | Tamanho do build registrado acima. **LCP, CLS e perfil de rede/dispositivo não medidos; nenhuma conformidade com RNF-03 é afirmada**                                                                                                                                                                                                   |
| M2-16 | Conforme     | README, ADRs 0005 a 0007, versões, este documento, hash e capturas. PR em rascunho aberto para revisão                                                                                                                                                                                                                                 |
| M2-17 | Conforme     | Sem segredos nem URLs externas em `src`; licenças de produção MIT, ISC e OFL-1.1 (fonte Inter); sem IA ativa, login ou dado real; nenhum push em `main`, merge ou deploy                                                                                                                                                               |

## Rastreabilidade E14-T01 a T24

| Teste     | Arquivo e nome do teste                                                                        | Resultado |
| --------- | ---------------------------------------------------------------------------------------------- | --------- |
| T01, T02  | `e14.app.test.tsx` "estado inicial, leitura e reflexão (C01)"; `e14.domain.test.ts`            | aprovado  |
| T03       | `e14.app.test.tsx`; `search.test.ts`; `e14.spec.ts`                                            | aprovado  |
| T04, T05  | `e14.domain.test.ts` "rascunho e duplicidade"                                                  | aprovado  |
| T06, T07  | `e14.domain.test.ts` "coerência de necessidade, inclusão e implementação"                      | aprovado  |
| T08       | `e14.domain.test.ts` "campos obrigatórios e limites"                                           | aprovado  |
| T09 a T12 | `e14.domain.test.ts` T09, T10, T11, T12                                                        | aprovado  |
| T13, T14  | `e14.domain.test.ts` T13, T14                                                                  | aprovado  |
| T15       | `e14.app.test.tsx` biblioteca; `e14.spec.ts`                                                   | aprovado  |
| T16 a T18 | `e14.domain.test.ts` T16, T17, T18; `e14.app.test.tsx` conclusão; `e14.spec.ts` fluxo completo | aprovado  |
| T19, T20  | `e14.domain.test.ts` invalidação seletiva, remoção de evidência                                | aprovado  |
| T21, T22  | `e14.domain.test.ts`, `e14.app.test.tsx`, `e14.spec.ts` backup inválido                        | aprovado  |
| T23       | `e14.app.test.tsx`; `e14.spec.ts` conflito entre duas abas                                     | aprovado  |
| T24       | `e14.spec.ts` navegação entre os seis ambientes                                                | aprovado  |

## DS-A01 a DS-A15

| ID     | Estado                                                                                                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DS-A01 | Parcial: tokens validados por teste (`tokens.test.ts`) e axe sem violações de contraste nos dois temas; hover e disabled não verificados individualmente em todas as telas |
| DS-A02 | Não avaliado manualmente; teclado coberto parcialmente por testes automatizados                                                                                            |
| DS-A03 | Parcial: axe; leitor de tela não avaliado                                                                                                                                  |
| DS-A04 | Parcial: 320 a 1440 px; zoom de 400% e aumento de fonte não avaliados                                                                                                      |
| DS-A05 | Não avaliado de forma sistemática (alvos de 44 px não medidos)                                                                                                             |
| DS-A06 | Parcial: cor não é o único indicador; reduced-motion não testado manualmente                                                                                               |
| DS-A07 | Conforme nos testes de rota e deep link; foco após diálogo coberto por testes de componente                                                                                |
| DS-A08 | Conforme: V-E14 com mensagem, resumo de erros e rascunho preservado                                                                                                        |
| DS-A09 | Conforme: indicador 0 de 1/1 de 1, sem G3                                                                                                                                  |
| DS-A10 | Parcial: capturas com 3 linhas e múltiplos vínculos; textos longos não testados                                                                                            |
| DS-A11 | Parcial: diálogos de remoção, reinício e restauração testados; leitor de tela não avaliado                                                                                 |
| DS-A12 | Parcial: tokens únicos; revisão visual por Felipe pendente                                                                                                                 |
| DS-A13 | Conforme nos testes de navegação                                                                                                                                           |
| DS-A14 | Parcial: sem chamadas externas, fontes locais; sem medição de LCP/CLS                                                                                                      |
| DS-A15 | Não avaliado (exige sessão observacional com Felipe)                                                                                                                       |

## Limitações e pontos para decisão

1. As páginas Especificação das Regras de Negócio V1, Modelo de Dados V1, Funcional dos Seis Ambientes V1, Arquitetura de Informação e Fluxos de Navegação, Arquitetura Técnica V1 e Matriz de Integração não foram consultadas nesta etapa. A implementação seguiu a especificação E14 (que incorpora as regras aplicáveis), a especificação de Interface e Design System e a seção 16 do registro de aceite. UX-A01 a A12 e RN/MD/EF ficam sem verificação integral até essa conferência.
2. Decisões de implementação que dependem de aprovação estão nos ADRs 0005, 0006 e 0007.
3. A URL pública do GitHub Pages não pôde ser verificada do ambiente de execução (proxy bloqueia github.io). O M2 não é publicado.
4. O aviso de alterações não salvas usa `beforeunload` e o indicador textual. Não há bloqueio de navegação interna com diálogo.
5. Itens manuais (leitor de tela, zoom, sessão observacional) permanecem "não avaliados".
