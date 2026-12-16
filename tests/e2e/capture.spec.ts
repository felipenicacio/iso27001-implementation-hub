import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/** Capturas de evidência visual do M2 (CAPTURE=1). Sessão fictícia concluída semeada via IndexedDB. */
test.skip(!process.env['CAPTURE'], 'capturas somente sob demanda (CAPTURE=1)');

const session = JSON.parse(readFileSync('tests/e2e/fixtures/completed-session.json', 'utf-8'));

const PAGES: [string, string][] = [
  ['e14-ficha', '#/jornada/etapas/E14'],
  ['ac14-aula', '#/academia/AC-14'],
  ['explorador-a515', '#/explorador/A.5.15'],
  ['lab14', '#/laboratorio/LAB-14'],
  ['lab14-linha-ex1401', '#/laboratorio/LAB-14/linhas/EX14-01'],
  ['aud14-linha-ex1401', '#/auditoria/AUD-14/linhas/EX14-01'],
  ['preferencias-backup', '#/preferencias'],
  ['inicio', '#/'],
];

async function seed(page: Page) {
  await page.goto('./#/ajuda');
  await page.evaluate(async (data) => {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('iso27001-hub', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('session');
      req.onsuccess = () => {
        const tx = req.result.transaction('session', 'readwrite');
        tx.objectStore('session').put(data, 'current');
        tx.oncomplete = () => {
          req.result.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });
  }, session);
}

const VARIANTS: [number, 'light' | 'dark'][] = [
  [320, 'light'],
  [375, 'light'],
  [375, 'dark'],
  [768, 'light'],
  [1024, 'light'],
  [1440, 'light'],
  [1440, 'dark'],
];

for (const [name, route] of PAGES) {
  for (const [width, theme] of VARIANTS) {
    test(`captura ${name} ${width} ${theme}`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'capturas geradas pelo projeto desktop');
      await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
      await page.addInitScript((t) => {
        window.localStorage.setItem('iso27001-hub:preferences', JSON.stringify({ theme: t }));
      }, theme);
      await seed(page);
      await page.goto(`./${route}`);
      await page.reload();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('networkidle');
      await page.screenshot({
        path: `docs/evidence/m2/${name}-${width}-${theme}.png`,
        fullPage: true,
      });
    });
  }
}
