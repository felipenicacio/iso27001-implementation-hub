// Valida o catálogo editorial e o conteúdo autoral do recorte E14: schema (Zod) e integridade referencial.
// Executado com o type stripping nativo do Node 24: node scripts/validate-content.ts
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCatalog } from '../src/domain/catalog/validate.ts';
import { parseE14Content } from '../src/domain/content/validate.ts';

const read = (relative: string): unknown =>
  JSON.parse(readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8'));

const fail = (title: string, issues: string[]): never => {
  console.error(`${title}:`);
  for (const issue of issues) console.error(`  - ${issue}`);
  process.exit(1);
};

const catalogResult = parseCatalog(read('../content/metadata/catalog.json'));
if (!catalogResult.ok) fail('Catálogo inválido', catalogResult.error);
const catalog = catalogResult.ok ? catalogResult.value : null;
if (!catalog) process.exit(1);

console.log(
  `Catálogo válido: versão ${catalog.catalogVersion}, escopo ${catalog.scope}, ` +
    `${catalog.phases.length} fases, ${catalog.steps.length} etapas, ${catalog.sources.length} fontes, ` +
    `${catalog.relations.length} relações, ${catalog.dependencies.length} dependências.`,
);

const contentResult = parseE14Content(read('../content/e14/content.json'), catalog);
if (!contentResult.ok) fail('Conteúdo E14 inválido', contentResult.error);
if (contentResult.ok) {
  const c = contentResult.value;
  console.log(
    `Conteúdo E14 válido: versão ${c.contentVersion}, ${c.lesson.sections.length} seções AC-14, ` +
      `${c.explorer.length} fichas, ${c.fragments.length} fragmentos, ${c.evidences.length} evidências de exemplo.`,
  );
}
