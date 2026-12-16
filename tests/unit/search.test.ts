import { describe, expect, it } from 'vitest';
import { buildSearchIndex, searchIndex } from '../../src/application/search.ts';
import { normalizeText } from '../../src/shared/text.ts';
import { loadE14Content } from '../../src/app/e14Content.ts';
import { loadCatalog } from './helpers.tsx';

describe('busca local determinística', () => {
  const index = buildSearchIndex(loadCatalog(), loadE14Content(loadCatalog()));

  it('normaliza acentos, caixa e espaços', () => {
    expect(normalizeText('  Mobilização   DO SGSI ')).toBe('mobilizacao do sgsi');
  });

  it('encontra fase por título, ignorando acentos e caixa', () => {
    const byTitle = searchIndex(index, 'mobilizacao');
    expect(byTitle.map((r) => r.id)).toEqual(['F1']);
    expect(searchIndex(index, 'TRATAMENTO')[0]?.href).toBe('/jornada/fases/03');
  });

  it('encontra por identificador e por todos os termos', () => {
    expect(searchIndex(index, 'f4').map((r) => r.id)).toEqual(['F4']);
    expect(searchIndex(index, 'avaliacao melhoria').map((r) => r.id)).toEqual(['F5']);
  });

  it('indexa somente a etapa disponível (E14); etapas planejadas não geram link falso', () => {
    expect(searchIndex(index, 'E14').find((r) => r.kindLabel === 'Etapa da jornada')?.href).toBe(
      '/jornada/etapas/E14',
    );
    expect(searchIndex(index, 'E12')).toEqual([]);
    expect(searchIndex(index, 'E13')).toEqual([]);
    expect(searchIndex(index, 'E15')).toEqual([]);
  });

  it('indexa os conteúdos do E14 nos ambientes, com destinos reais', () => {
    expect(searchIndex(index, 'AC-14')[0]?.href).toBe('/academia/AC-14');
    expect(searchIndex(index, 'A.5.15', 'explorador')[0]?.href).toBe('/explorador/A.5.15');
    expect(searchIndex(index, 'LAB-14', 'laboratorio')).toHaveLength(1);
    expect(searchIndex(index, 'AUD-14', 'auditoria')).toHaveLength(1);
    expect(searchIndex(index, 'BIB-14', 'biblioteca')).toHaveLength(1);
  });

  it('retorna vazio para consulta vazia ou sem correspondência', () => {
    expect(searchIndex(index, '   ')).toEqual([]);
    expect(searchIndex(index, 'inexistente')).toEqual([]);
  });

  it('aplica filtro de ambiente', () => {
    expect(searchIndex(index, 'operacao', 'jornada')).toHaveLength(1);
    expect(searchIndex(index, 'operacao', 'laboratorio')).toHaveLength(0);
  });
});
