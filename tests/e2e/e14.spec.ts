import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const E14_ROUTES = [
  '#/jornada/etapas/E14',
  '#/academia',
  '#/academia/AC-14',
  '#/explorador',
  '#/explorador/6.1.3',
  '#/explorador/A.5.15',
  '#/explorador/A.7.11',
  '#/laboratorio',
  '#/laboratorio/LAB-14',
  '#/laboratorio/LAB-14/linhas/EX14-01',
  '#/laboratorio/LAB-14/evidencias',
  '#/auditoria',
  '#/auditoria/AUD-14',
  '#/biblioteca',
  '#/biblioteca/BIB-14-01',
  '#/preferencias',
];

async function fillLine01(page: Page) {
  await page.goto('./#/laboratorio/LAB-14/linhas/EX14-01');
  await page.getByRole('radio', { name: 'Necessário', exact: true }).check();
  await page.getByLabel('Tipo de motivo da necessidade').selectOption('risk');
  await page.getByLabel(/Justificativa da necessidade/).fill('Risco fictício de acesso indevido.');
  await page.getByRole('radio', { name: 'Incluído na SoA' }).check();
  await page.getByLabel(/Justificativa da inclusão/).fill('O controle trata o risco descrito.');
  await page.getByLabel('Estado declarado de implementação').selectOption('implemented');
  await page
    .getByLabel(/Justificativa da declaração/)
    .fill('Regra definida e amostra de execução.');
}

test.describe('E14: fluxo integrado dos seis ambientes', () => {
  test('percorre o exercício do início à conclusão e restaura após recarregar e via backup', async ({
    page,
    browserName,
  }, info) => {
    test.skip(info.project.name !== 'desktop', 'fluxo completo executado no viewport desktop');
    void browserName;

    // C01: leitura e reflexão
    await page.goto('./#/academia/AC-14');
    await page.getByRole('button', { name: 'Marcar leitura como concluída' }).click();
    await page
      .getByRole('textbox', { name: 'Sua reflexão' })
      .fill('Necessidade, inclusão e implementação são decisões distintas.');
    await page.getByRole('button', { name: 'Confirmar reflexão' }).click();
    await expect(page.getByText('Reflexão confirmada.')).toBeVisible();

    // Evidências do exercício
    await page.goto('./#/laboratorio/LAB-14/evidencias');
    for (const id of ['EV14-01', 'EV14-02', 'EV14-04']) {
      await page.getByRole('button', { name: new RegExp(`Adicionar ao exercício.*${id}`) }).click();
      await expect(page.getByText('Evidência adicionada ao exercício.')).toBeVisible();
    }

    // V-E14-08: implementado sem vínculo
    await fillLine01(page);
    await page.getByRole('button', { name: 'Registrar linha' }).click();
    await expect(page.getByRole('alert')).toContainText('V-E14-08');

    // com evidências: registra
    await page.getByRole('checkbox', { name: /EV14-01/ }).check();
    await page.getByRole('checkbox', { name: /EV14-02/ }).check();
    await page.getByRole('button', { name: 'Registrar linha' }).click();
    await expect(page.getByText('Linha registrada.')).toBeVisible();

    // EX14-02: exclusão justificada
    await page.goto('./#/laboratorio/LAB-14/linhas/EX14-02');
    await page.getByRole('radio', { name: 'Não necessário' }).check();
    await page.getByLabel('Tipo de motivo da necessidade').selectOption('reasoned_context');
    await page
      .getByLabel(/Justificativa da necessidade/)
      .fill('O ambiente fictício não tem o ativo físico.');
    await page.getByRole('radio', { name: 'Excluído da SoA' }).check();
    await page
      .getByLabel(/Justificativa da inclusão/)
      .fill('Exclusão justificada pelo contexto do exemplo.');
    await page.getByRole('button', { name: 'Registrar linha' }).click();
    await expect(page.getByText('Linha registrada.')).toBeVisible();

    // Revisão (C04/C05)
    await page.goto('./#/laboratorio/LAB-14');
    for (const box of await page
      .getByRole('group', { name: 'Itens da revisão' })
      .getByRole('checkbox')
      .all()) {
      await box.check();
    }
    await page.getByRole('button', { name: 'Confirmar revisão' }).click();
    await expect(page.getByText('Salvo neste navegador.')).toBeVisible();

    // Exame (C03/C06) de cada linha
    for (const id of ['EX14-01', 'EX14-02']) {
      await page.goto(`./#/auditoria/AUD-14/linhas/${id}`);
      const groups = await page.getByRole('group', { name: /^AUD14-Q/ }).all();
      for (const group of groups)
        await group.getByRole('radio', { name: 'Suficiente', exact: true }).check();
      await page.getByRole('radio', { name: 'Sustentada no exemplo analisado' }).check();
      await page
        .getByLabel('Justificativa da conclusão')
        .fill('Os registros sustentam o estado declarado neste exemplo.');
      await page.getByLabel('Limitações da análise').fill('Vale somente para o exemplo fornecido.');
      await page.getByRole('button', { name: 'Registrar exame' }).click();
      await expect(
        page.getByText('Exame registrado sobre a revisão atual da linha.'),
      ).toBeVisible();
    }

    // Conclusão explícita
    await page.goto('./#/jornada/etapas/E14');
    await expect(page.getByText('Exercício E14: 0 de 1')).toBeVisible();
    const confirm = page.getByRole('button', { name: 'Verificar e concluir exercício' });
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await page.getByRole('dialog').getByRole('button', { name: 'Confirmar conclusão' }).click();
    await expect(page.getByText('Exercício concluído', { exact: true })).toBeVisible();
    await expect(page.getByText('Exercício E14: 1 de 1')).toBeVisible();

    // Persistência após recarregar (E14-T18)
    await page.reload();
    await expect(page.getByText('Exercício E14: 1 de 1')).toBeVisible();

    // Início e Jornada refletem o progresso real
    await page.goto('./#/');
    await expect(page.getByText('Exercício E14: 1 de 1')).toBeVisible();

    // Exportar backup (E14-T21)
    await page.goto('./#/preferencias');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Exportar backup' }).click(),
    ]);
    const path = await download.path();
    const backup = JSON.parse(readFileSync(path, 'utf-8'));
    expect(backup.kind).toBe('iso27001-hub-backup');
    expect(backup.session.e14.completion).not.toBeNull();

    // Reiniciar e restaurar
    await page.getByRole('button', { name: 'Reiniciar dados locais' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Reiniciar dados' }).click();
    await expect(page.getByText(/Dados locais removidos/)).toBeVisible();
    await page.goto('./#/jornada/etapas/E14');
    await expect(page.getByText('Exercício E14: 0 de 1')).toBeVisible();

    await page.goto('./#/preferencias');
    await page.getByLabel(/Restaurar backup/).setInputFiles(path);
    const review = page.getByRole('dialog', { name: 'Revisar backup antes de restaurar' });
    await expect(review).toContainText('Exercício E14: 2 linha(s)');
    await review.getByRole('button', { name: 'Restaurar e substituir dados' }).click();
    await expect(page.getByText(/Backup restaurado/)).toBeVisible();
    await page.goto('./#/jornada/etapas/E14');
    await expect(page.getByText('Exercício E14: 1 de 1')).toBeVisible();
  });

  test('backup inválido é rejeitado sem alterar os dados (E14-T22)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'executado no viewport desktop');
    await page.goto('./#/preferencias');
    await page.getByLabel(/Restaurar backup/).setInputFiles({
      name: 'ruim.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ não é json'),
    });
    const dialog = page.getByRole('dialog', { name: 'Não foi possível ler este backup' });
    await expect(dialog).toContainText(
      'Não foi possível restaurar este arquivo. Confira a versão e o escopo do exercício.',
    );
  });

  test('conflito entre abas bloqueia a gravação e orienta atualizar (E14-T23)', async ({
    browser,
  }, info) => {
    test.skip(info.project.name !== 'desktop', 'executado no viewport desktop');
    const context = await browser.newContext({ baseURL: info.project.use.baseURL! });
    const a = await context.newPage();
    const b = await context.newPage();
    await a.goto('./#/academia/AC-14');
    await a.getByRole('button', { name: 'Marcar leitura como concluída' }).click();
    await expect(a.getByText('Salvo neste navegador.')).toBeVisible();
    await b.goto('./#/academia/AC-14');
    await expect(b.getByRole('button', { name: 'Desmarcar leitura' })).toBeVisible();
    // A grava de novo; B ainda acredita na revisão anterior
    await a.getByRole('button', { name: 'Desmarcar leitura' }).click();
    await expect(a.getByText('Salvo neste navegador.')).toBeVisible();
    await b.getByRole('textbox', { name: 'Sua reflexão' }).fill('texto na aba B');
    await b.getByRole('button', { name: 'Confirmar reflexão' }).click();
    await expect(
      b.getByText('Dados alterados em outra aba', { exact: true }).first(),
    ).toBeVisible();
    await expect(b.getByRole('textbox', { name: 'Sua reflexão' })).toHaveValue('texto na aba B');
    await b.getByRole('button', { name: 'Atualizar dados' }).first().click();
    await b.getByRole('button', { name: 'Confirmar reflexão' }).click();
    await expect(b.getByText('Reflexão confirmada.')).toBeVisible();
    await context.close();
  });

  test('navega pelos seis ambientes por links reais e retorna (E14-T24)', async ({ page }) => {
    await page.goto('./#/jornada/etapas/E14');
    const hops: [string, string][] = [
      ['Aula AC-14', 'AC-14'],
      ['Laboratório LAB-14', 'LAB-14'],
      ['Auditoria AUD-14', 'AUD-14'],
    ];
    for (const [link, heading] of hops) {
      await page.getByRole('link', { name: link, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1 })).toContainText(heading);
      await page
        .getByRole('main')
        .getByRole('link', { name: 'Etapa E14: Elaborar SoA' })
        .first()
        .click();
      await expect(page.getByRole('heading', { level: 1 })).toContainText('E14');
    }
    await page.goto('./#/explorador');
    await page.getByRole('link', { name: /A\.7\.11/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('A.7.11');
    await page.goBack();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Explorador ISO 27001' }),
    ).toBeVisible();
  });
});

for (const theme of ['light', 'dark'] as const) {
  for (const route of E14_ROUTES) {
    test(`axe e sem estouro horizontal: ${route} (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => {
        window.localStorage.setItem('iso27001-hub:preferences', JSON.stringify({ theme: t }));
      }, theme);
      await page.goto(`./${route}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    });
  }
}
