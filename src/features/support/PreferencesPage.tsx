import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { useE14 } from '../../app/e14.tsx';
import { usePreferences } from '../../app/preferences.tsx';
import { useServices } from '../../app/services.tsx';
import { useSession } from '../../app/session.tsx';
import {
  MAX_BACKUP_BYTES,
  buildBackup,
  checkBackupCompatibility,
  parseBackup,
  restoreBackup,
  serializeBackup,
} from '../../application/backup.ts';
import { Button } from '../../components/Button.tsx';
import { InlineFeedback } from '../../components/Feedback.tsx';
import { ConfirmDialog } from '../../components/Form.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import type { BackupEnvelope, Theme } from '../../domain/session/schema.ts';
import { formatDateTime } from '../../shared/format.ts';
import { describeStorageError } from '../../shared/storageMessages.ts';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

const RESTORE_FAILED =
  'Não foi possível restaurar este arquivo. Confira a versão e o escopo do exercício.';

type Review =
  | { kind: 'ok'; envelope: BackupEnvelope; fileName: string }
  | { kind: 'error'; message: string; fileName: string };

function summarize(envelope: BackupEnvelope): string[] {
  const e14 = envelope.session?.e14;
  const lines = e14?.deliverable?.lines ?? [];
  return [
    `Exportado em ${formatDateTime(envelope.exportedAt)}.`,
    `Escopo ${envelope.scope}; catálogo ${envelope.catalogVersion}.`,
    envelope.session
      ? `Sessão iniciada em ${formatDateTime(envelope.session.startedAt)}.`
      : 'O backup não contém sessão.',
    e14
      ? `Exercício E14: ${lines.length} linha(s), ${e14.evidence.filter((e) => e.status === 'active').length} evidência(s) ativa(s), ${e14.examinations.length} exame(s)${e14.completion ? ', concluído' : ''}.`
      : 'Sem dados do exercício E14.',
  ];
}

/** UX19: tema, dados locais, backup (exportar e restaurar com revisão) e reinício. */
export function PreferencesPage() {
  const { theme, setTheme, saveError, refresh } = usePreferences();
  const services = useServices();
  const { state, reload, replaceSession, conflict } = useSession();
  const { reference } = useE14();
  const fileId = useId();
  const [review, setReview] = useState<Review | null>(null);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [resetting, setResetting] = useState(false);
  const session = state.status === 'ready' ? state.session : null;

  const exportBackup = () => {
    const envelope = buildBackup({
      catalog: services.catalog,
      session,
      preferences: services.preferences.load(),
      now: services.now(),
    });
    const text = serializeBackup(envelope);
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iso27001-hub-backup-${services.now().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice({
      tone: 'info',
      text: 'Backup gerado. O arquivo contém os registros do exercício E14 em texto legível: guarde-o em local seguro e não inclua dados reais.',
    });
  };

  const onFile = async (file: File | undefined) => {
    setNotice(null);
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      setReview({
        kind: 'error',
        fileName: file.name,
        message: 'O arquivo excede o tamanho máximo aceito para backup (2 MiB).',
      });
      return;
    }
    const text = await file.text();
    const parsed = parseBackup(text);
    if (!parsed.ok) {
      setReview({
        kind: 'error',
        fileName: file.name,
        message: `${RESTORE_FAILED} ${parsed.error.message}`,
      });
      return;
    }
    const compatible = checkBackupCompatibility(parsed.value, services.catalog, reference);
    if (!compatible.ok) {
      setReview({
        kind: 'error',
        fileName: file.name,
        message: `${RESTORE_FAILED} ${compatible.error.message}`,
      });
      return;
    }
    setReview({ kind: 'ok', envelope: compatible.value, fileName: file.name });
  };

  const confirmRestore = async () => {
    if (review?.kind !== 'ok') return;
    setRestoring(true);
    try {
      await restoreBackup(review.envelope, {
        sessions: services.sessions,
        preferences: services.preferences,
      });
      await reload();
      refresh();
      setNotice({
        tone: 'info',
        text: 'Backup restaurado. Os dados locais foram substituídos pelos do arquivo.',
      });
    } catch (error) {
      setNotice({ tone: 'error', text: `${RESTORE_FAILED} ${describeStorageError(error)}` });
    } finally {
      setRestoring(false);
      setReview(null);
    }
  };

  const confirmReset = async () => {
    setResetting(false);
    const result = await replaceSession(null);
    setNotice(
      result.ok
        ? {
            tone: 'info',
            text: 'Dados locais removidos deste navegador. O Hub voltou ao estado inicial.',
          }
        : { tone: 'error', text: result.error.message },
    );
  };

  return (
    <>
      <PageHeader title="Preferências e dados locais" />

      <div className="flex flex-col gap-8">
        {saveError ? (
          <InlineFeedback tone="error" title="Preferência não salva">
            {saveError}
          </InlineFeedback>
        ) : null}
        {notice ? <InlineFeedback tone={notice.tone}>{notice.text}</InlineFeedback> : null}
        {conflict ? (
          <InlineFeedback tone="warning" title="Dados alterados em outra aba">
            Os dados foram alterados em outra aba ou janela.{' '}
            <button type="button" className="link" onClick={() => void reload()}>
              Atualizar dados
            </button>
          </InlineFeedback>
        ) : null}

        <fieldset className="flex flex-col gap-2">
          <legend className="type-section-title mb-2">Tema</legend>
          {THEMES.map((option) => (
            <label key={option.value} className="flex min-h-11 items-center gap-3">
              <input
                type="radio"
                name="tema"
                value={option.value}
                checked={theme === option.value}
                onChange={() => setTheme(option.value)}
                className="size-5 accent-primary"
              />
              <span className="type-body-ui">{option.label}</span>
            </label>
          ))}
        </fieldset>

        <section aria-labelledby="dados-locais">
          <h2 id="dados-locais" className="type-section-title mb-2">
            Dados locais
          </h2>
          <p className="type-body-reading reading mb-3">
            O progresso fica neste navegador, sem conta. Limpar os dados do site ou trocar de
            navegador pode apagá-lo. Use o backup para preservar ou mover seus dados.{' '}
            <Link to="/ajuda" className="link">
              Ajuda e limites
            </Link>
          </p>
          {state.status === 'loading' ? (
            <p className="type-meta text-fg-muted">Carregando dados locais…</p>
          ) : null}
          {state.status === 'error' ? (
            <InlineFeedback tone="error" title="Dados locais indisponíveis">
              {state.message}
            </InlineFeedback>
          ) : null}
          {state.status === 'ready' ? (
            <p className="type-body-ui" role="status">
              {state.session
                ? `Sessão local iniciada em ${formatDateTime(state.session.startedAt)}.`
                : 'Nenhuma sessão local iniciada.'}
            </p>
          ) : null}
        </section>

        <section aria-labelledby="backup" className="flex flex-col gap-3">
          <h2 id="backup" className="type-section-title">
            Backup
          </h2>
          <p className="type-body-ui reading">
            Exporte seus dados em um arquivo JSON ou restaure um backup deste Hub. Antes de
            restaurar, você revisa o conteúdo do arquivo; nada é alterado até a sua confirmação. Não
            há envio para servidores.
          </p>
          <div className="flex flex-wrap items-end gap-4">
            <Button variant="secondary" onClick={exportBackup} disabled={state.status !== 'ready'}>
              Exportar backup
            </Button>
            <div className="flex flex-col gap-1">
              <label htmlFor={fileId} className="type-label">
                Restaurar backup (arquivo .json, até 2 MiB)
              </label>
              <input
                id={fileId}
                type="file"
                accept="application/json,.json"
                onChange={(event) => {
                  void onFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
                className="type-body-ui w-full max-w-full min-w-0"
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="reiniciar" className="flex flex-col gap-3">
          <h2 id="reiniciar" className="type-section-title">
            Reiniciar dados locais
          </h2>
          <p className="type-body-ui reading">
            Remove a sessão e os registros do exercício deste navegador. Exporte um backup antes se
            quiser preservá-los.
          </p>
          <div>
            <Button variant="secondary" onClick={() => setResetting(true)} disabled={!session}>
              Reiniciar dados locais
            </Button>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={review !== null}
        title={
          review?.kind === 'error'
            ? 'Não foi possível ler este backup'
            : 'Revisar backup antes de restaurar'
        }
        confirmLabel={review?.kind === 'ok' ? 'Restaurar e substituir dados' : 'Fechar'}
        cancelLabel={review?.kind === 'ok' ? 'Cancelar' : 'Voltar'}
        onConfirm={() => (review?.kind === 'ok' ? void confirmRestore() : setReview(null))}
        onCancel={() => setReview(null)}
        busy={restoring}
      >
        {review?.kind === 'error' ? (
          <>
            <p>Arquivo: {review.fileName}</p>
            <p>{review.message}</p>
            <p>Seus dados atuais não foram alterados.</p>
          </>
        ) : review?.kind === 'ok' ? (
          <>
            <p>Arquivo: {review.fileName}</p>
            <ul className="list-disc pl-5">
              {summarize(review.envelope).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p>
              Ao confirmar, os dados locais atuais deste navegador serão substituídos pelos do
              arquivo. Em caso de falha, os dados atuais são preservados.
            </p>
          </>
        ) : null}
      </ConfirmDialog>
      <ConfirmDialog
        open={resetting}
        title="Reiniciar os dados locais?"
        confirmLabel="Reiniciar dados"
        onConfirm={() => void confirmReset()}
        onCancel={() => setResetting(false)}
      >
        <p>
          A sessão e todos os registros do exercício E14 serão removidos deste navegador. A ação não
          pode ser desfeita. Considere exportar um backup antes.
        </p>
      </ConfirmDialog>
    </>
  );
}
