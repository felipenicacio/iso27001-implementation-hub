import { describe, expect, it } from 'vitest';
import { buildSearchIndex, searchIndex } from '../../src/application/search.ts';
import { normalizeText } from '../../src/shared/text.ts';
import { loadCatalog } from './helpers.tsx';

describe('busca local determinística', () => {
  const index = buildSearchIndex(loadCatalog());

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

  it('não indexa etapas ainda não disponíveis (sem link falso)', () => {
    expect(searchIndex(index, 'E14')).toEqual([]);
    expect(searchIndex(index, 'declaracao')).toEqual([]);
  });

  it('retorna vazio para consulta vazia ou sem correspondência', () => {
    expect(searchIndex(index, '   ')).toEqual([]);
    expect(searchIndex(index, 'inexistente')).toEqual([]);
  });

  it('aplica filtro de ambiente', () => {
    expect(searchIndex(index, 'operacao', 'jornada')).toHaveLength(1);
    expect(searchIndex(index, 'operacao', 'academia')).toHaveLength(0);
  });
});
