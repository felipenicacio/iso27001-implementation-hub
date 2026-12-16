// Valida o catálogo editorial: schema (Zod) e integridade referencial.
// Executado com o type stripping nativo do Node 24: node scripts/validate-content.ts
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCatalog } from '../src/domain/catalog/validate.ts';

const file = fileURLToPath(new URL('../content/metadata/catalog.json', import.meta.url));
const result = parseCatalog(JSON.parse(readFileSync(file, 'utf8')));

if (!result.ok) {
  console.error('Catálogo inválido:');
  for (const issue of result.error) console.error(`  - ${issue}`);
  process.exit(1);
}

const c = result.value;
console.log(
  `Catálogo válido: versão ${c.catalogVersion}, escopo ${c.scope}, ` +
    `${c.phases.length} fases, ${c.steps.length} etapas, ${c.sources.length} fontes, ` +
    `${c.relations.length} relações, ${c.dependencies.length} dependências.`,
);
