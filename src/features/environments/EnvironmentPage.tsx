import { NAV_ITEMS } from '../../app/navigation.ts';
import { ButtonLink } from '../../components/Button.tsx';
import { EmptyState } from '../../components/Feedback.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { NotFoundPage } from '../support/NotFoundPage.tsx';

/**
 * Catálogo de um ambiente de consulta. Enquanto não há conteúdo publicado, o estado vazio informa
 * a situação real, sem cartões, links ou downloads inexistentes (DS-A13).
 */
export function EnvironmentPage({ id }: { id: string }) {
  const item = NAV_ITEMS.find((n) => n.id === id);
  if (!item) return <NotFoundPage />;
  return (
    <>
      <PageHeader title={item.label} description={item.description} />
      <EmptyState
        title="Nenhum conteúdo publicado neste ambiente"
        actions={
          <>
            <ButtonLink to="/buscar" variant="secondary">
              Buscar no Hub
            </ButtonLink>
            <ButtonLink to="/" variant="quiet">
              Voltar ao Início
            </ButtonLink>
          </>
        }
      >
        Esta é a fundação técnica do protótipo. Os conteúdos deste ambiente ainda não foram
        publicados nesta versão.
      </EmptyState>
    </>
  );
}
