import { NavLink } from 'react-router-dom';
import { NAV_ITEMS } from '../app/navigation.ts';

/**
 * DS-02: item = ícone + rótulo + seleção. Em modo compacto (rail) o rótulo permanece acessível.
 * O estado ativo usa aria-current, fundo e peso de fonte, não apenas cor.
 */
export function NavList({
  compact = false,
  onNavigate,
}: {
  /** compact: rail em todos os tamanhos; 'xl' exibe rótulos a partir de 1280 px. */
  compact?: boolean | 'until-xl';
  onNavigate?: () => void;
}) {
  const labelClass =
    compact === true ? 'sr-only' : compact === 'until-xl' ? 'sr-only xl:not-sr-only' : '';
  return (
    <nav aria-label="Principal">
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.id}>
              <NavLink
                to={item.path}
                end={item.end}
                onClick={onNavigate}
                title={item.label}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-control px-3 text-fg transition-colors duration-[120ms] hover:bg-selected ${
                    isActive ? 'bg-selected font-semibold' : 'font-medium'
                  }`
                }
              >
                <Icon aria-hidden="true" className="size-6 shrink-0" />
                <span className={labelClass}>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
