import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, ShieldCheck, Sun } from 'lucide-react';
import { IconButton } from '../components/Button.tsx';
import { NavList } from '../components/NavList.tsx';
import { Sheet } from '../components/Sheet.tsx';
import { InlineFeedback } from '../components/Feedback.tsx';
import { usePreferences } from './preferences.tsx';
import { useSession } from './session.tsx';

/**
 * DS-01 AppShell. Breakpoints: >= 1280 sidebar de 256 px (recolhível para rail de 64 px);
 * 768 a 1279 rail de 64 px com menu em painel; < 768 cabeçalho compacto e menu em painel.
 */
export function AppShell() {
  const { theme, setTheme, sidebarCollapsed, setSidebarCollapsed } = usePreferences();
  const { conflict, reload } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const firstRender = useRef(true);
  const navigate = useNavigate();

  // Após navegação de rota, o foco vai para a região principal (UX: foco previsível).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus();
  }, [pathname]);

  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const q = String(data.get('q') ?? '').trim();
    navigate(q ? `/buscar?q=${encodeURIComponent(q)}` : '/buscar');
  };

  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  const sidebarWidth = sidebarCollapsed ? 'xl:w-16' : 'xl:w-64';
  const contentPad = sidebarCollapsed ? 'xl:pl-16' : 'xl:pl-64';

  return (
    <div className="min-h-dvh bg-background text-fg">
      {/* O href com fragmento alteraria a rota (HashRouter); por isso o foco é movido por script. */}
      <a
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-control focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Ir para o conteúdo
      </a>

      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden w-16 flex-col gap-4 border-r border-line bg-surface p-2 md:flex ${sidebarWidth}`}
      >
        <Link to="/" className="flex min-h-11 items-center gap-3 rounded-control px-3 text-fg">
          <ShieldCheck aria-hidden="true" className="size-6 shrink-0 text-accent" />
          <span className={`type-label ${sidebarCollapsed ? 'sr-only' : 'sr-only xl:not-sr-only'}`}>
            ISO 27001 Hub
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto">
          <NavList compact={sidebarCollapsed ? true : 'until-xl'} />
        </div>
        <IconButton
          label={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden xl:inline-flex"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen aria-hidden="true" className="size-5" />
          ) : (
            <PanelLeftClose aria-hidden="true" className="size-5" />
          )}
        </IconButton>
      </aside>

      <div className={`md:pl-16 ${contentPad}`}>
        <header className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b border-line bg-surface px-4 py-2 md:min-h-16 md:px-5 lg:px-6 xl:px-8">
          <IconButton label="Abrir menu" onClick={() => setMenuOpen(true)} className="xl:hidden">
            <Menu aria-hidden="true" className="size-5" />
          </IconButton>
          <Link to="/" className="type-label shrink-0 text-fg md:hidden">
            ISO 27001 Hub
          </Link>
          <form
            role="search"
            onSubmit={onSearch}
            className="ml-auto flex min-w-0 flex-1 justify-end gap-2"
          >
            <label htmlFor="global-search" className="sr-only">
              Buscar no Hub
            </label>
            <input
              id="global-search"
              name="q"
              type="search"
              autoComplete="off"
              placeholder="Buscar no Hub"
              className="type-body-ui min-h-11 w-full min-w-0 max-w-sm rounded-control border border-control bg-surface px-3 text-fg placeholder:text-fg-muted"
            />
            <IconButton label="Pesquisar" type="submit">
              <Search aria-hidden="true" className="size-5" />
            </IconButton>
          </form>
          <IconButton
            label={`Mudar para tema ${nextTheme === 'dark' ? 'escuro' : 'claro'}`}
            onClick={() => setTheme(nextTheme)}
          >
            {theme === 'dark' ? (
              <Sun aria-hidden="true" className="size-5" />
            ) : (
              <Moon aria-hidden="true" className="size-5" />
            )}
          </IconButton>
        </header>

        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="mx-auto w-full max-w-[var(--hub-container-max)] px-4 py-6 md:px-5 lg:px-6 xl:px-8"
        >
          {conflict ? (
            <div className="mb-4">
              <InlineFeedback tone="warning" title="Dados alterados em outra aba">
                Os dados locais foram alterados em outra aba ou janela. Novas alterações ficam
                bloqueadas até você atualizar.{' '}
                <button type="button" className="link" onClick={() => void reload()}>
                  Atualizar dados
                </button>
              </InlineFeedback>
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>

      <Sheet open={menuOpen} title="Menu" onClose={() => setMenuOpen(false)}>
        <NavList onNavigate={() => setMenuOpen(false)} />
      </Sheet>
    </div>
  );
}
