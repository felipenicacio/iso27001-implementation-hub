# ADR 0003: Roteamento com react-router-dom 7.18.7 e HashRouter

- Status: aprovado pelo product owner (M0)

## Contexto

O hosting futuro é GitHub Pages, que não oferece fallback de rotas para SPA.

## Decisão

`react-router-dom` 7.18.7 com `HashRouter`. Base do Vite: `/iso27001-implementation-hub/`. O link "Ir para o conteúdo" foca o `main` por script, sem alterar o hash. Rotas desconhecidas caem na tela UX21.

## Consequências

URLs com `#`. Não há dependência de configuração do servidor. O pacote `react-router` 8.x não foi adotado.
