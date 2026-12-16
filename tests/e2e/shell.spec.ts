import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = [
  '#/',
  '#/jornada',
  '#/jornada/fases/03',
  '#/preferencias',
  '#/ajuda',
  '#/rota-inexistente',
];

test.describe('shell responsivo', () => {
  test('carrega o Início sem estouro horizontal', async ({ page }) => {
    await page.goto('./#/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('navega pelos ambientes e mantém a rota por hash', async ({ page }) => {
    await page.goto('./#/');
    await page.goto('./#/biblioteca');
    await expect(page.getByRole('heading', { level: 1, name: 'Biblioteca' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Biblioteca' })).toBeVisible();
  });

  test('o link de salto não altera o hash', async ({ page }) => {
    await page.goto('./#/jornada');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#\/jornada$/);
    await expect(page.getByRole('main')).toBeFocused();
  });

  test('tema escolhido persiste após recarregar', async ({ page }) => {
    await page.goto('./#/preferencias');
    await page.getByRole('radio', { name: 'Escuro' }).check();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('sessão iniciada persiste após recarregar (IndexedDB)', async ({ page }) => {
    await page.goto('./#/');
    await page.getByRole('button', { name: 'Iniciar jornada' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Jornada de Implementação' }),
    ).toBeVisible();
    await page.goto('./#/');
    await expect(page.getByRole('link', { name: 'Continuar jornada' })).toBeVisible();
  });

  for (const theme of ['light', 'dark'] as const) {
    for (const route of ROUTES) {
      test(`axe sem violações graves: ${route} (${theme})`, async ({ page }) => {
        await page.addInitScript((t) => {
          window.localStorage.setItem('iso27001-hub:preferences', JSON.stringify({ theme: t }));
        }, theme);
        await page.goto(`./${route}`);
        await expect(page.getByRole('main')).toBeVisible();
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
          .analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
});
