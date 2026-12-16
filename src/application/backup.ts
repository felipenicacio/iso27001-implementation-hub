import type { CatalogRelease } from '../domain/catalog/schema.ts';
import { BackupEnvelopeSchema, STORAGE_SCHEMA_VERSION } from '../domain/session/schema.ts';
import type { BackupEnvelope, JourneySession, Preferences } from '../domain/session/schema.ts';
import type { PreferencesRepository, SessionRepository } from './ports.ts';
import { err, ok } from '../shared/result.ts';
import type { Result } from '../shared/result.ts';
import { checkE14Integrity } from '../domain/e14/rules.ts';
import type { Reference } from '../domain/e14/rules.ts';

/** Limite de tamanho do arquivo de backup, aplicado antes de qualquer parsing (importação segura). */
export const MAX_BACKUP_BYTES = 2_097_152;

export type BackupErrorCode =
  | 'too_large'
  | 'invalid_json'
  | 'unsupported_version'
  | 'invalid_schema'
  | 'inconsistent'
  | 'scope_mismatch';

export interface BackupError {
  code: BackupErrorCode;
  message: string;
}

export function buildBackup(input: {
  catalog: CatalogRelease;
  session: JourneySession | null;
  preferences: Preferences;
  now: Date;
}): BackupEnvelope {
  return {
    kind: 'iso27001-hub-backup',
    schemaVersion: STORAGE_SCHEMA_VERSION,
    catalogVersion: input.catalog.catalogVersion,
    methodologyVersion: input.catalog.methodologyVersion,
    rulesVersion: input.catalog.rulesVersion,
    scope: input.catalog.scope,
    exportedAt: input.now.toISOString(),
    session: input.session,
    preferences: input.preferences,
  };
}

export function serializeBackup(envelope: BackupEnvelope): string {
  return JSON.stringify(envelope, null, 2);
}

/**
 * Lê um backup sem executar conteúdo: limite de tamanho, JSON, versão, schema estrito e consistência.
 * Nunca confia em valores recebidos; nenhum efeito colateral no armazenamento.
 */
export function parseBackup(text: string): Result<BackupEnvelope, BackupError> {
  if (new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) {
    return err({
      code: 'too_large',
      message: 'O arquivo excede o tamanho máximo aceito para backup (2 MiB).',
    });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return err({ code: 'invalid_json', message: 'O arquivo não é um JSON válido.' });
  }

  if (
    typeof raw === 'object' &&
    raw !== null &&
    'schemaVersion' in raw &&
    raw.schemaVersion !== STORAGE_SCHEMA_VERSION
  ) {
    return err({
      code: 'unsupported_version',
      message: 'A versão deste backup é incompatível com esta versão do Hub.',
    });
  }

  const parsed = BackupEnvelopeSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first ? first.path.join('.') || '(raiz)' : '(raiz)';
    return err({
      code: 'invalid_schema',
      message: `O arquivo não segue o formato de backup do Hub (campo: ${where}).`,
    });
  }

  const envelope = parsed.data;
  const { session } = envelope;
  if (session && (session.scope !== envelope.scope || session.updatedAt < session.startedAt)) {
    return err({
      code: 'inconsistent',
      message: 'O backup contém uma sessão inconsistente com seu próprio cabeçalho.',
    });
  }

  return ok(envelope);
}

/** MD-12: um backup de outro escopo não pode ser importado como se fosse deste. */
export function checkBackupCompatibility(
  envelope: BackupEnvelope,
  catalog: CatalogRelease,
  reference?: Reference,
): Result<BackupEnvelope, BackupError> {
  if (envelope.scope !== catalog.scope) {
    return err({
      code: 'scope_mismatch',
      message: 'Este backup pertence a outro escopo do Hub e não pode ser importado aqui.',
    });
  }
  // Integridade referencial do exercício (sem referências órfãs, duplicidades ou revisões futuras).
  const e14 = envelope.session?.e14;
  if (reference && e14) {
    const problems = checkE14Integrity(e14, reference);
    if (problems.length > 0) {
      return err({
        code: 'inconsistent',
        message: `O backup contém registros do exercício inconsistentes (${problems.length} problema(s)). Nada foi restaurado.`,
      });
    }
  }
  return ok(envelope);
}

export interface RestoreDeps {
  sessions: SessionRepository;
  preferences: PreferencesRepository;
}

/**
 * Restaura sessão e preferências. Se qualquer etapa falhar, o estado anterior é restaurado
 * e o erro é propagado (MD-08, RN de importação: nenhuma substituição parcial).
 */
export async function restoreBackup(envelope: BackupEnvelope, deps: RestoreDeps): Promise<void> {
  const previousSession = await deps.sessions.load();
  const previousPreferences = deps.preferences.load();

  // A revisão restaurada sempre supera a anterior, para que outra aba aberta detecte o conflito.
  const restored = envelope.session
    ? {
        ...envelope.session,
        revision: Math.max(previousSession?.revision ?? 0, envelope.session.revision ?? 0) + 1,
      }
    : null;
  await deps.sessions.replace(restored);
  try {
    deps.preferences.save(envelope.preferences);
  } catch (error) {
    await deps.sessions.replace(previousSession);
    deps.preferences.save(previousPreferences);
    throw error;
  }
}
