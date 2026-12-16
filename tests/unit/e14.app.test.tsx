import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  MAX_BACKUP_BYTES,
  buildBackup,
  checkBackupCompatibility,
  parseBackup,
  restoreBackup,
  serializeBackup,
} from '../../src/application/backup.ts';
import { StorageError } from '../../src/application/ports.ts';
import { evaluateExercise } from '../../src/domain/e14/rules.ts';
import { content, readyState, ref } from './e14.helpers.ts';
import {
  MemoryPreferencesRepository,
  MemorySessionRepository,
  loadCatalog,
  makeServices,
  renderApp,
  sampleSession,
} from './helpers.tsx';

const progressText = () =>
  screen
    .getByText(/Exercício E14:/)
    .parentElement?.textContent?.replace(/\s+/g, ' ')
    .trim();

const sessionWith = (e14: ReturnType<typeof readyState>['state'], revision = 1) =>
  sampleSession({ e14, revision });

describe('E14-T01 primeira visita e consulta livre', () => {
  it('abre a ficha E14 sem sessão, com aviso de recorte, sem criar dados', async () => {
    const services = makeServices();
    renderApp('/jornada/etapas/E14', services);
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'E14 Elaborar Declaração de Aplicabilidade',
      }),
    ).toBeInTheDocument();
    expect(progressText()).toBe('Exercício E14: 0 de 1');
    expect(
      screen.getAllByText(/não avalia o marco G3|G3 \(não avaliado neste protótipo\)/).length,
    ).toBeGreaterThan(0);
    expect((services.sessions as MemorySessionRepository).session).toBeNull();
  });
});

describe('E14-T02/T04 reflexão persistida e restaurada', () => {
  it('confirmar a reflexão grava na sessão e reabrir restaura o texto', async () => {
    const user = userEvent.setup();
    const repo = new MemorySessionRepository();
    const services = makeServices({ sessions: repo });
    const first = renderApp('/academia/AC-14', services);
    await user.click(await screen.findByRole('button', { name: 'Marcar leitura como concluída' }));
    await user.type(screen.getByRole('textbox', { name: 'Sua reflexão' }), 'Distinção própria.');
    await user.click(screen.getByRole('button', { name: 'Confirmar reflexão' }));
    await waitFor(() => expect(repo.session?.e14?.reflection?.confirmed).toBe(true));
    expect(repo.session?.e14?.reading.done).toBe(true);
    first.unmount();
    renderApp('/academia/AC-14', services);
    expect(await screen.findByRole('textbox', { name: 'Sua reflexão' })).toHaveValue(
      'Distinção própria.',
    );
    expect(screen.getByText('Reflexão confirmada.')).toBeInTheDocument();
  });

  it('reflexão vazia mostra erro V-E14-06 e nada é gravado', async () => {
    const user = userEvent.setup();
    const repo = new MemorySessionRepository();
    renderApp('/academia/AC-14', makeServices({ sessions: repo }));
    await user.click(await screen.findByRole('button', { name: 'Confirmar reflexão' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('V-E14-06');
    expect(repo.session).toBeNull();
  });
});

describe('E14-T03/T15/T24 ambientes, relações e biblioteca', () => {
  it('os seis ambientes têm destinos reais e o Explorador lista as três fichas', async () => {
    const user = userEvent.setup();
    renderApp('/explorador');
    for (const label of ['6.1.3', 'A.5.15', 'A.7.11']) {
      expect(await screen.findByRole('link', { name: new RegExp(label) })).toBeInTheDocument();
    }
    await user.click(screen.getByRole('link', { name: /A\.5\.15/ }));
    expect(await screen.findByRole('heading', { level: 1, name: /A\.5\.15/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Etapa E14: Elaborar SoA' })).toHaveAttribute(
      'href',
      '/jornada/etapas/E14',
    );
  });

  it('BIB-14 é guia textual: sem link de download e sem prometer arquivo', async () => {
    renderApp('/biblioteca/BIB-14-01');
    expect(await screen.findByText(/Não há arquivo para baixar/)).toBeInTheDocument();
    expect(document.querySelector('a[download]')).toBeNull();
    expect(screen.queryByRole('link', { name: /baixar|download/i })).toBeNull();
  });

  it('todos os links internos das páginas do recorte resolvem para rotas existentes', async () => {
    for (const route of [
      '/academia/AC-14',
      '/explorador/6.1.3',
      '/biblioteca/BIB-14-01',
      '/laboratorio/LAB-14',
      '/auditoria/AUD-14',
      '/jornada/etapas/E14',
    ]) {
      const { unmount, container } = renderApp(route);
      await screen.findByRole('heading', { level: 1 });
      const hrefs = [...container.querySelectorAll('main a[href^="/"]')].map((a) =>
        a.getAttribute('href')!,
      );
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        const { unmount: u2 } = renderApp(href);
        expect(
          screen.queryByRole('heading', { level: 1, name: 'Conteúdo não localizado' }),
        ).toBeNull();
        u2();
      }
      unmount();
    }
  });
});

describe('Laboratório: fluxo de uma linha pela interface', () => {
  it('V-E14-08 aparece no campo e nada é gravado; com evidência o registro é salvo', async () => {
    const user = userEvent.setup();
    const repo = new MemorySessionRepository();
    renderApp('/laboratorio/LAB-14/linhas/EX14-01', makeServices({ sessions: repo }));
    await screen.findByRole('heading', { level: 1, name: /EX14-01/ });
    await user.click(screen.getByRole('radio', { name: 'Necessário' }));
    await user.selectOptions(screen.getByLabelText('Tipo de motivo da necessidade'), 'risk');
    await user.type(screen.getByLabelText(/Justificativa da necessidade/), 'Risco fictício.');
    await user.click(screen.getByRole('radio', { name: 'Incluído na SoA' }));
    await user.type(screen.getByLabelText(/Justificativa da inclusão/), 'Trata o risco.');
    await user.selectOptions(
      screen.getByLabelText('Estado declarado de implementação'),
      'implemented',
    );
    await user.type(screen.getByLabelText(/Justificativa da declaração/), 'Há regra.');
    await user.click(screen.getByRole('button', { name: 'Registrar linha' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('V-E14-08');
    expect(alert).toHaveTextContent('Vincule evidência que sustente a implementação declarada');
    expect(repo.session).toBeNull();
  });
});

describe('E14-T23 falha de gravação e conflito entre abas', () => {
  it('falha de armazenamento: V-E14-14, sem confirmação falsa, rascunho continua na tela', async () => {
    const user = userEvent.setup();
    const repo = new MemorySessionRepository();
    repo.failReplace = new StorageError('quota', 'cheio');
    renderApp('/academia/AC-14', makeServices({ sessions: repo }));
    await user.type(await screen.findByRole('textbox', { name: 'Sua reflexão' }), 'texto');
    await user.click(screen.getByRole('button', { name: 'Confirmar reflexão' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível salvar no navegador',
    );
    expect(repo.session).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Sua reflexão' })).toHaveValue('texto');
    expect(screen.queryByText('Reflexão confirmada.')).toBeNull();
    expect(screen.getByText('Reflexão ainda não confirmada.')).toBeInTheDocument();
  });

  it('conflito de revisão: gravação bloqueada, banner orienta atualizar, nada é sobrescrito', async () => {
    const user = userEvent.setup();
    const repo = new MemorySessionRepository(sampleSession({ revision: 1 }));
    renderApp('/academia/AC-14', makeServices({ sessions: repo }));
    await screen.findByRole('textbox', { name: 'Sua reflexão' });
    // outra aba grava uma revisão mais nova
    const other = sampleSession({ revision: 7, e14: readyState().state });
    repo.session = other;
    await user.type(screen.getByRole('textbox', { name: 'Sua reflexão' }), 'minha edição');
    await user.click(screen.getByRole('button', { name: 'Confirmar reflexão' }));
    expect(await screen.findByText('Dados alterados em outra aba')).toBeInTheDocument();
    expect(repo.session).toBe(other);
    expect(screen.getByRole('textbox', { name: 'Sua reflexão' })).toHaveValue('minha edição');
    await user.click(screen.getByRole('button', { name: 'Atualizar dados' }));
    await waitFor(() => expect(screen.queryByText('Dados alterados em outra aba')).toBeNull());
  });
});

describe('E14-T21/T22 backup e restauração', () => {
  const catalog = loadCatalog();
  const { state } = readyState();
  const envelope = buildBackup({
    catalog,
    session: sessionWith(state),
    preferences: { theme: 'dark' },
    now: new Date('2026-12-16T12:00:00Z'),
  });

  it('T21: exportar e restaurar preserva registros e recalcula o progresso', async () => {
    const parsed = parseBackup(serializeBackup(envelope));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const compat = checkBackupCompatibility(parsed.value, catalog, ref);
    expect(compat.ok).toBe(true);
    const sessions = new MemorySessionRepository(sampleSession({ revision: 4 }));
    const preferences = new MemoryPreferencesRepository();
    await restoreBackup(parsed.value, { sessions, preferences });
    expect(sessions.session?.e14).toEqual(state);
    expect(sessions.session?.revision).toBe(5);
    expect(preferences.value.theme).toBe('dark');
    expect(evaluateExercise(sessions.session!.e14!, ref).criteria.every((c) => c.met)).toBe(true);
  });

  it('T22: JSON inválido, versão incompatível, escopo outro, órfão e acima do limite são rejeitados', () => {
    expect(parseBackup('{nao json').ok).toBe(false);
    expect(parseBackup(JSON.stringify({ ...envelope, schemaVersion: 2 })).ok).toBe(false);
    expect(parseBackup('x'.repeat(MAX_BACKUP_BYTES + 1))).toMatchObject({
      ok: false,
      error: { code: 'too_large' },
    });
    const otherScope = { ...envelope, scope: 'full-v1', session: null };
    const parsedOther = parseBackup(JSON.stringify(otherScope));
    if (parsedOther.ok)
      expect(checkBackupCompatibility(parsedOther.value, catalog, ref).ok).toBe(false);
    const orphan = structuredClone(envelope);
    orphan.session!.e14!.examinations[0]!.lineId = '99999999-9999-4999-8999-999999999999';
    const parsedOrphan = parseBackup(JSON.stringify(orphan));
    expect(parsedOrphan.ok).toBe(true);
    if (parsedOrphan.ok) {
      const r = checkBackupCompatibility(parsedOrphan.value, catalog, ref);
      expect(r.ok).toBe(false);
    }
    const extra = JSON.parse(JSON.stringify(envelope));
    extra.session.e14.deliverable.campoDesconhecido = 1;
    expect(parseBackup(JSON.stringify(extra)).ok).toBe(false);
  });

  it('T22: falha ao restaurar preserva o estado anterior', async () => {
    const previous = sampleSession({ revision: 2 });
    const sessions = new MemorySessionRepository(previous);
    const preferences = new MemoryPreferencesRepository();
    preferences.failSave = true;
    await expect(restoreBackup(envelope, { sessions, preferences })).rejects.toBeInstanceOf(
      StorageError,
    );
    expect(sessions.session).toBe(previous);
  });

  it('interface: restaurar mostra revisão do arquivo e só substitui após confirmar', async () => {
    const user = userEvent.setup();
    const repo = new MemorySessionRepository(sampleSession({ revision: 1 }));
    renderApp('/preferencias', makeServices({ sessions: repo }));
    const input = await screen.findByLabelText(/Restaurar backup/);
    const file = new File([serializeBackup(envelope)], 'backup.json', { type: 'application/json' });
    await user.upload(input, file);
    const dialog = await screen.findByRole('dialog', { name: 'Revisar backup antes de restaurar' });
    expect(within(dialog).getByText(/Exercício E14: 2 linha/)).toBeInTheDocument();
    expect(repo.session?.e14).toBeUndefined();
    await user.click(within(dialog).getByRole('button', { name: 'Restaurar e substituir dados' }));
    await waitFor(() => expect(repo.session?.e14).toBeDefined());
    expect(await screen.findByText(/Backup restaurado/)).toBeInTheDocument();
  });

  it('interface: arquivo inválido mostra V-E14-16 e preserva os dados', async () => {
    const user = userEvent.setup();
    const previous = sampleSession({ revision: 1 });
    const repo = new MemorySessionRepository(previous);
    renderApp('/preferencias', makeServices({ sessions: repo }));
    const input = await screen.findByLabelText(/Restaurar backup/);
    await user.upload(input, new File(['{ruim'], 'ruim.json', { type: 'application/json' }));
    const dialog = await screen.findByRole('dialog', { name: 'Não foi possível ler este backup' });
    expect(dialog).toHaveTextContent(
      'Não foi possível restaurar este arquivo. Confira a versão e o escopo do exercício.',
    );
    expect(repo.session).toBe(previous);
  });

  it('interface: reiniciar remove a sessão após confirmação', async () => {
    const user = userEvent.setup();
    const repo = new MemorySessionRepository(sampleSession({ revision: 1 }));
    renderApp('/preferencias', makeServices({ sessions: repo }));
    await user.click(await screen.findByRole('button', { name: 'Reiniciar dados locais' }));
    const dialog = await screen.findByRole('dialog', { name: 'Reiniciar os dados locais?' });
    await user.click(within(dialog).getByRole('button', { name: 'Reiniciar dados' }));
    await waitFor(() => expect(repo.session).toBeNull());
  });
});

describe('Etapa E14 com pendências', () => {
  it('verificar mostra o motivo de cada critério pendente e não conclui', async () => {
    const user = userEvent.setup();
    const repo = new MemorySessionRepository();
    renderApp('/jornada/etapas/E14', makeServices({ sessions: repo }));
    await user.click(await screen.findByRole('button', { name: 'Verificar e concluir exercício' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Critério C01 pendente');
    expect(alert).toHaveTextContent('Critério C06 pendente');
    expect(repo.session).toBeNull();
  });
});

describe('Etapa E14 com exercício pronto', () => {
  it('conclusão exige confirmação explícita e mostra 1 de 1 apenas do exercício', async () => {
    const user = userEvent.setup();
    const repo = new MemorySessionRepository(sessionWith(readyState().state));
    renderApp('/jornada/etapas/E14', makeServices({ sessions: repo }));
    const button = await screen.findByRole('button', { name: 'Verificar e concluir exercício' });
    await waitFor(() => expect(button).toBeEnabled());
    expect(progressText()).toBe('Exercício E14: 0 de 1');
    await user.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Confirmar conclusão do exercício?' });
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar conclusão' }));
    await waitFor(() => expect(repo.session?.e14?.completion).not.toBeNull());
    expect(await screen.findByText('Exercício concluído')).toBeInTheDocument();
    expect(progressText()).toBe('Exercício E14: 1 de 1');
    expect(content.criteria).toHaveLength(6);
  });
});
