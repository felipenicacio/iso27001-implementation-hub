import type { ReactNode } from 'react';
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
        <SessionProvider>{children}</SessionProvider>
      </PreferencesProvider>
    </ServicesProvider>
  );
}
