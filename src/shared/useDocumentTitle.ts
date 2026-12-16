import { useEffect } from 'react';

const SUFFIX = 'ISO 27001 Implementation Hub';

/** Atualiza o título da página a cada rota (UX: título único por tela). */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title === SUFFIX ? SUFFIX : `${title} | ${SUFFIX}`;
  }, [title]);
}
