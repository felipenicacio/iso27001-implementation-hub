import { StorageError } from '../application/ports.ts';

/** Mensagens acionáveis para falhas de armazenamento local (sem falso sucesso). */
export function describeStorageError(error: unknown): string {
  if (error instanceof StorageError) {
    switch (error.code) {
      case 'unavailable':
        return 'Não foi possível acessar o armazenamento deste navegador. Verifique se o armazenamento do site está permitido e tente novamente.';
      case 'quota':
        return 'O armazenamento deste navegador está cheio. Libere espaço e tente novamente.';
      case 'corrupted':
        return 'Os dados locais salvos estão inválidos ou corrompidos. Nada foi apagado automaticamente.';
      case 'conflict':
        return 'Os dados foram alterados em outra aba ou janela. Atualize os dados antes de continuar; o que você digitou nesta tela continua aqui.';
      case 'unknown':
        return 'Não foi possível salvar no navegador. Tente novamente.';
    }
  }
  return 'Não foi possível salvar no navegador. Tente novamente.';
}
