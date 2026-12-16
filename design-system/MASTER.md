# Design System: Master e Overrides

Fonte oficial: especificação no Notion (seção 2). Este arquivo documenta a implementação.

## Master

- Tokens em `tokens.json`; CSS gerado por `npm run tokens`.
- Cores semânticas claro/escuro. Controles usam `border-control`; `border` é só decorativo.
- Foco: anel de 2px com 2px de afastamento (`focus-gap`), nunca direto sobre o botão primário.
- Tipografia Inter local (`@fontsource-variable/inter`). Espaçamento 4 a 64px, raios 8/12, movimento 120/200ms com `prefers-reduced-motion`.
- Layout: sidebar 256px (recolhível a 64px) em 1280px ou mais; rail de 64px entre 768 e 1279px; cabeçalho de 56px com menu em painel abaixo de 768px.

## Overrides

Nenhum. Qualquer override por página exige aprovação e registro aqui.

## Componentes

`Button`, `ButtonLink`, `IconButton`, `PageHeader`, `Breadcrumb`, `InlineFeedback`, `EmptyState`, `StatusLabel`, `NavList`, `Sheet` (elemento `<dialog>` nativo). Nenhum componente shadcn/ui foi instalado no M1.
