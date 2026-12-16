import { ButtonLink } from '../../components/Button.tsx';
import { EmptyState } from '../../components/Feedback.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';

/** UX21: rota inválida com recuperação clara, nunca tela vazia. */
export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Conteúdo não localizado" />
      <EmptyState
        title="Este endereço não existe ou o conteúdo ainda não foi publicado"
        actions={
          <>
            <ButtonLink to="/">Voltar ao Início</ButtonLink>
            <ButtonLink to="/buscar" variant="secondary">
              Buscar no Hub
            </ButtonLink>
          </>
        }
      >
        Verifique o endereço ou use a busca para localizar o conteúdo.
      </EmptyState>
    </>
  );
}
