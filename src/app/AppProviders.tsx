import type { ReactNode } from 'react';
import { E14Provider } from './e14.tsx';
import { PreferencesProvider } from './preferences.tsx';
import { ServicesProvider } from './services.tsx';
import type { AppServices } from './services.tsx';
import { SessionProvider } from './session.tsx';

export function AppProviders({
  services,
  children,
}: {
  services: AppServices;
  children: ReactNode;
}) {
  return (
    <ServicesProvider services={services}>
      <PreferencesProvider>
        <SessionProvider>
          <E14Provider>{children}</E14Provider>
        </SessionProvider>
      </PreferencesProvider>
    </ServicesProvider>
  );
}
