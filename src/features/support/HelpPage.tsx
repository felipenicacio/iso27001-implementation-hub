import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader.tsx';

/** UX20: funcionamento, armazenamento e limites. Texto derivado das decisões aprovadas no Notion. */
export function HelpPage() {
  return (
    <>
      <PageHeader title="Ajuda e limites" description="Como o Hub funciona e o que ele não faz." />
      <div className="type-body-reading reading flex flex-col gap-6">
        <section aria-labelledby="h-local">
          <h2 id="h-local" className="type-section-title mb-2">
            Dados no seu navegador
          </h2>
          <p>
            O Hub é público e não tem login. O progresso fica armazenado neste navegador e pode ser
            perdido se você limpar os dados do site ou trocar de navegador ou de dispositivo. Use
            apenas dados educacionais não sensíveis: não registre informações pessoais, de clientes
            ou credenciais.
          </p>
        </section>
        <section aria-labelledby="h-cert">
          <h2 id="h-cert" className="type-section-title mb-2">
            Não é certificação
          </h2>
          <p>
            O Hub é uma ferramenta educacional. Ele não emite certificação acreditada e não
            substitui uma auditoria realizada por um organismo certificador independente.
          </p>
        </section>
        <section aria-labelledby="h-norma">
          <h2 id="h-norma" className="type-section-title mb-2">
            Normas ISO
          </h2>
          <p>
            Os textos das normas ISO/IEC não são reproduzidos. As explicações do Hub são autorais e
            não substituem a leitura da norma obtida por meios autorizados.
          </p>
        </section>
        <section aria-labelledby="h-ia">
          <h2 id="h-ia" className="type-section-title mb-2">
            Sem inteligência artificial
          </h2>
          <p>
            Esta versão funciona integralmente sem IA e não envia seus dados para nenhum serviço.
          </p>
        </section>
        <p>
          <Link to="/preferencias" className="link">
            Ir para Preferências
          </Link>
        </p>
      </div>
    </>
  );
}
