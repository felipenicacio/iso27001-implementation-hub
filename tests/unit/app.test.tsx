import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StorageError } from '../../src/application/ports.ts';
import {
  MemoryPreferencesRepository,
  MemorySessionRepository,
  makeServices,
  renderApp,
  sampleSession,
} from './helpers.tsx';

const ENVIRONMENTS = [
  'Jornada de Implementação',
  'Academia',
  'Explorador ISO 27001',
  'Laboratório Prático',
  'Auditoria e Certificação',
  'Biblioteca',
];

describe('AppShell e navegação', () => {
  it('apresenta os seis ambientes, Início e Preferências no menu principal', async () => {
    renderApp('/');
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    for (const label of [...ENVIRONMENTS, 'Início', 'Preferências']) {
      expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument();
    }
    expect(
      await screen.findByRole('heading', { level: 1, name: 'ISO 27001 Implementation Hub' }),
    ).toBeVisible();
  });

  it('navega para cada ambiente e atualiza título, H1 e item ativo', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    for (const label of ENVIRONMENTS.slice(1)) {
      await user.click(within(nav).getByRole('link', { name: label }));
      expect(await screen.findByRole('heading', { level: 1, name: label })).toBeInTheDocument();
      expect(document.title).toBe(`${label} | ISO 27001 Implementation Hub`);
      expect(within(nav).getByRole('link', { name: label })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(
        screen.queryByText('Nenhum conteúdo publicado neste ambiente'),
      ).not.toBeInTheDocument();
    }
  });

  it('move o foco para a região principal após navegar', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    await user.click(within(nav).getByRole('link', { name: 'Biblioteca' }));
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  });

  it('o link "Ir para o conteúdo" foca o main sem alterar a rota', async () => {
    const user = userEvent.setup();
    renderApp('/jornada');
    await user.click(screen.getByRole('link', { name: 'Ir para o conteúdo' }));
    expect(screen.getByRole('main')).toHaveFocus();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Jornada de Implementação' }),
    ).toBeInTheDocument();
  });

  it('abre e fecha o menu em painel, devolvendo o fechamento por botão', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Abrir menu' }));
    const dialog = document.querySelector('dialog');
    expect(dialog).toHaveAttribute('open');
    await user.click(screen.getByRole('button', { name: 'Fechar menu' }));
    expect(dialog).not.toHaveAttribute('open');
  });
});

describe('rotas e recuperação de erro', () => {
  it('mostra a visão das seis fases (UX02)', () => {
    renderApp('/jornada');
    const list = within(screen.getByRole('main')).getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(6);
  });

  it('abre o detalhe da fase por deep link (UX03)', () => {
    renderApp('/jornada/fases/03');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Tratamento e desenho' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Marco G3: não avaliado neste protótipo/)).toBeInTheDocument();
    // E12, E13, E15 e E16 são informativas; somente E14 tem link.
    expect(screen.getAllByText('Ainda não disponível')).toHaveLength(4);
    expect(screen.getByRole('link', { name: 'Abrir etapa' })).toHaveAttribute(
      'href',
      '/jornada/etapas/E14',
    );
    expect(screen.getByText('Exercício E14:', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Trilha de navegação' })).toBeInTheDocument();
  });

  it('rota inválida mostra recuperação (UX21)', () => {
    renderApp('/rota/que/nao/existe');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Conteúdo não localizado' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao Início' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buscar no Hub' })).toBeInTheDocument();
  });

  it('fase inexistente e detalhes de ambientes inexistentes caem em UX21', () => {
    for (const route of [
      '/jornada/fases/09',
      '/academia/AC-99',
      '/laboratorio/LAB-99',
      '/explorador/9.9.9',
      '/biblioteca/BIB-99',
      '/laboratorio/LAB-14/linhas/EX14-99',
    ]) {
      const { unmount } = renderApp(route);
      expect(
        screen.getByRole('heading', { level: 1, name: 'Conteúdo não localizado' }),
      ).toBeInTheDocument();
      unmount();
    }
  });

  it('etapa conhecida mas não publicada informa indisponibilidade, sem página vazia', () => {
    renderApp('/jornada/etapas/E15');
    expect(
      screen.getByRole('heading', { name: 'Esta etapa ainda não está disponível' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar à fase' })).toHaveAttribute(
      'href',
      '/jornada/fases/03',
    );
  });

  it('etapa inexistente cai em UX21', () => {
    renderApp('/jornada/etapas/E01');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Conteúdo não localizado' }),
    ).toBeInTheDocument();
  });

  it('exibe ajuda com os limites de dados e certificação (UX20)', () => {
    renderApp('/ajuda');
    expect(screen.getByText(/não emite certificação acreditada/)).toBeInTheDocument();
  });
});

describe('iniciar jornada e persistência local', () => {
  it('cria a sessão, persiste e navega para a Jornada', async () => {
    const user = userEvent.setup();
    const { services } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: 'Iniciar jornada' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Jornada de Implementação' }),
    ).toBeInTheDocument();
    const sessions = services.sessions as MemorySessionRepository;
    expect(sessions.session?.scope).toBe('prototype-e14');
    expect(sessions.session?.startedAt).toBe('2026-12-16T12:00:00.000Z');
  });

  it('com sessão existente oferece "Continuar jornada" e mostra a data real', async () => {
    const services = makeServices({ sessions: new MemorySessionRepository(sampleSession()) });
    renderApp('/', services);
    expect(await screen.findByRole('link', { name: 'Continuar jornada' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Iniciar jornada' })).not.toBeInTheDocument();
    expect(screen.getByText(/Sessão local iniciada em/)).toBeInTheDocument();
  });

  it('não confirma sucesso nem navega quando a gravação falha', async () => {
    const user = userEvent.setup();
    const sessions = new MemorySessionRepository();
    sessions.failReplace = new StorageError('quota', 'cheio');
    const { services } = renderApp('/', makeServices({ sessions }));
    await user.click(await screen.findByRole('button', { name: 'Iniciar jornada' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'armazenamento deste navegador está cheio',
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'ISO 27001 Implementation Hub' }),
    ).toBeInTheDocument();
    expect((services.sessions as MemorySessionRepository).session).toBeNull();
  });

  it('informa falha ao carregar dados locais sem bloquear a navegação', async () => {
    const sessions = new MemorySessionRepository();
    sessions.failLoad = new StorageError('unavailable', 'sem idb');
    renderApp('/', makeServices({ sessions }));
    expect(await screen.findByText(/Dados locais indisponíveis/)).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(nav).getByRole('link', { name: 'Biblioteca' })).toBeInTheDocument();
  });
});

describe('tema e preferências', () => {
  it('alterna e persiste o tema, refletindo no documento', async () => {
    const user = userEvent.setup();
    const preferences = new MemoryPreferencesRepository({ theme: 'light' });
    renderApp('/', makeServices({ preferences }));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'));
    await user.click(screen.getByRole('button', { name: 'Mudar para tema escuro' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(preferences.value.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Mudar para tema claro' })).toBeInTheDocument();
  });

  it('a tela de preferências permite escolher o tema', async () => {
    const user = userEvent.setup();
    renderApp(
      '/preferencias',
      makeServices({ preferences: new MemoryPreferencesRepository({ theme: 'light' }) }),
    );
    expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Escuro' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('informa falha ao salvar a preferência, sem falso sucesso', async () => {
    const user = userEvent.setup();
    const preferences = new MemoryPreferencesRepository({ theme: 'light' });
    preferences.failSave = true;
    renderApp('/preferencias', makeServices({ preferences }));
    await user.click(screen.getByRole('radio', { name: 'Escuro' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Preferência não salva');
  });
});

describe('busca (UX18)', () => {
  it('pesquisa pelo cabeçalho e lista resultados reais com contagem anunciada', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.type(screen.getByRole('searchbox', { name: 'Buscar no Hub' }), 'tratamento');
    await user.click(screen.getByRole('button', { name: 'Pesquisar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Busca' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2 resultados para “tratamento”.');
    expect(screen.getByRole('link', { name: 'Tratamento e desenho' })).toHaveAttribute(
      'href',
      '/jornada/fases/03',
    );
  });

  it('informa ausência de resultados e permite limpar filtros', async () => {
    renderApp('/buscar?q=zzz&ambiente=academia');
    expect(screen.getByText(/Nenhum conteúdo disponível para este termo/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeInTheDocument();
  });

  it('não lista etapas ainda não publicadas', () => {
    renderApp('/buscar?q=E15');
    expect(screen.getByText(/Nenhum conteúdo disponível para este termo/)).toBeInTheDocument();
  });
});
