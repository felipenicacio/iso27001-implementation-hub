import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import tokens from '../../design-system/tokens.json';

type Mode = 'light' | 'dark';
const color = (name: keyof typeof tokens.color, mode: Mode): string => tokens.color[name][mode];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

describe('tokens do Design System', () => {
  // [descrição, foreground, background, claro esperado, escuro esperado] conforme tabela 2.1 do Notion.
  const pairs: [string, keyof typeof tokens.color, keyof typeof tokens.color, number, number][] = [
    ['texto principal/superfície', 'text-primary', 'surface', 17.85, 15.59],
    ['texto secundário/superfície', 'text-secondary', 'surface', 7.58, 11.51],
    ['texto principal/fundo', 'text-primary', 'background', 17.06, 17.09],
    ['texto do botão primário', 'on-primary', 'primary', 6.7, 10.38],
    ['link/superfície', 'primary', 'surface', 6.7, 9.47],
    ['link selecionado', 'primary', 'selected-surface', 5.49, 6.38],
    ['sucesso', 'success', 'success-surface', 6.49, 9.53],
    ['atenção', 'warning', 'warning-surface', 6.37, 9.17],
    ['erro', 'error', 'error-surface', 5.3, 7.34],
    ['borda de controle/superfície', 'border-control', 'surface', 4.76, 3.59],
    ['borda de controle/fundo', 'border-control', 'background', 4.55, 3.93],
    ['foco/superfície', 'focus', 'surface', 5.17, 9.47],
    ['foco/fundo', 'focus', 'background', 4.94, 10.38],
    ['hover do botão primário', 'on-primary', 'primary-hover', 8.72, 13.18],
  ];

  it.each(pairs)('contraste %s reproduz a análise ratificada', (_name, fg, bg, light, dark) => {
    expect(contrast(color(fg, 'light'), color(bg, 'light'))).toBeCloseTo(light, 1);
    expect(contrast(color(fg, 'dark'), color(bg, 'dark'))).toBeCloseTo(dark, 1);
  });

  it('textos comuns atingem 4,5:1 e controles/foco atingem 3:1 nos dois temas', () => {
    const textPairs: [keyof typeof tokens.color, keyof typeof tokens.color][] = [
      ['text-primary', 'surface'],
      ['text-secondary', 'surface'],
      ['text-primary', 'background'],
      ['on-primary', 'primary'],
      ['on-primary', 'primary-hover'],
      ['primary', 'surface'],
      ['success', 'success-surface'],
      ['warning', 'warning-surface'],
      ['error', 'error-surface'],
      ['text-primary', 'selected-surface'],
      ['disabled-text', 'surface'],
    ];
    const nonText: [keyof typeof tokens.color, keyof typeof tokens.color][] = [
      ['border-control', 'surface'],
      ['border-control', 'background'],
      ['focus', 'surface'],
      ['focus', 'background'],
    ];
    for (const mode of ['light', 'dark'] as const) {
      for (const [fg, bg] of textPairs) {
        expect(
          contrast(color(fg, mode), color(bg, mode)),
          `${fg}/${bg} ${mode}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
      for (const [fg, bg] of nonText) {
        expect(
          contrast(color(fg, mode), color(bg, mode)),
          `${fg}/${bg} ${mode}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('registra o achado ratificado: foco direto sobre botão primário é insuficiente', () => {
    expect(contrast(color('focus', 'light'), color('primary', 'light'))).toBeLessThan(3);
    expect(contrast(color('focus', 'dark'), color('primary', 'dark'))).toBeLessThan(3);
  });

  it('o CSS gerado está consistente com a fonte canônica', () => {
    expect(() =>
      execFileSync(process.execPath, ['scripts/build-tokens.mjs', '--check'], { stdio: 'pipe' }),
    ).not.toThrow();
  });
});
