// Gera src/styles/tokens.generated.css a partir de design-system/tokens.json (fonte canônica).
// Uso: node scripts/build-tokens.mjs [--check]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokensPath = join(root, 'design-system', 'tokens.json');
const outPath = join(root, 'src', 'styles', 'tokens.generated.css');

const tokens = JSON.parse(readFileSync(tokensPath, 'utf8'));

const px = (n) => `${n / 16}rem`;
const colorVars = (mode) =>
  Object.entries(tokens.color)
    .map(([name, values]) => `  --hub-${name}: ${values[mode]};`)
    .join('\n');

const typeVars = (mode) =>
  Object.entries(tokens.typography)
    .map(([name, t]) => `  --hub-type-${name}-size: ${px(t[mode])};`)
    .join('\n');

const typeStatic = Object.entries(tokens.typography)
  .map(
    ([name, t]) =>
      `  --hub-type-${name}-weight: ${t.weight};\n  --hub-type-${name}-lh: ${t.lineHeight};`,
  )
  .join('\n');

const spaceVars = tokens.space.map((s) => `  --hub-space-${s}: ${px(s)};`).join('\n');

const css = `/* ARQUIVO GERADO por scripts/build-tokens.mjs. Não editar manualmente.
   Fonte canônica: design-system/tokens.json (versão ${tokens.version}). */

:root,
:root[data-theme='light'] {
  color-scheme: light;
${colorVars('light')}
}

:root[data-theme='dark'] {
  color-scheme: dark;
${colorVars('dark')}
}

:root {
${typeVars('desktop')}
${typeStatic}
${spaceVars}
  --hub-radius-control: ${px(tokens.radius.control)};
  --hub-radius-panel: ${px(tokens.radius.panel)};
  --hub-motion-fast: ${tokens.motionMs.fast}ms;
  --hub-motion-base: ${tokens.motionMs.base}ms;
  --hub-container-max: ${px(tokens.layout.containerMax)};
  --hub-sidebar-open: ${px(tokens.layout.sidebarOpen)};
  --hub-sidebar-rail: ${px(tokens.layout.sidebarRail)};
  --hub-header-desktop: ${px(tokens.layout.headerDesktop)};
  --hub-header-mobile: ${px(tokens.layout.headerMobile)};
  --hub-reading-max: ${tokens.layout.readingMaxCh}ch;
  --hub-control-height: ${px(tokens.layout.controlHeight)};
}

@media (max-width: 767px) {
  :root {
${typeVars('mobile')}
  }
}
`;

if (process.argv.includes('--check')) {
  const current = existsSync(outPath) ? readFileSync(outPath, 'utf8') : '';
  if (current !== css) {
    console.error(
      'tokens.generated.css está desatualizado em relação a design-system/tokens.json. Execute: npm run tokens',
    );
    process.exit(1);
  }
  console.log('tokens.generated.css consistente com design-system/tokens.json.');
} else {
  writeFileSync(outPath, css);
  console.log(`Gerado ${outPath}`);
}
