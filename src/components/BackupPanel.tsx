import { forwardRef, useState } from 'react';
import { backupJson, exportText, parseBackup } from '../lib/backup';
import type { MealheiroState } from '../lib/types';

interface Props {
  state: MealheiroState;
  open: boolean;
  onToggle: (open: boolean) => void;
  onBackupDone: () => void;
  onRestore: (s: MealheiroState) => void;
}

/** Exportar em texto, copiar cópia de segurança e restaurar. */
export const BackupPanel = forwardRef<HTMLDetailsElement, Props>(function BackupPanel(
  { state, open, onToggle, onBackupDone, onRestore },
  ref,
) {
  const [message, setMessage] = useState('');
  const [fallback, setFallback] = useState<string | null>(null);
  const [pasted, setPasted] = useState('');
  const [confirmRestore, setConfirmRestore] = useState<MealheiroState | null>(null);

  async function copy(text: string, label: string): Promise<void> {
    setFallback(null);
    try {
      await navigator.clipboard.writeText(text);
      setMessage(`${label} copiada. Cola-a onde quiseres.`);
    } catch {
      setFallback(text);
      setMessage('Não deu para copiar sozinho: o texto está em baixo, copia-o à mão.');
    }
  }

  function restore(): void {
    if (confirmRestore) {
      onRestore(confirmRestore);
      setConfirmRestore(null);
      setPasted('');
      setMessage('Cópia restaurada.');
      return;
    }
    const parsed = parseBackup(pasted);
    if (!parsed) {
      setMessage('Isto não parece uma cópia de segurança desta app.');
      return;
    }
    setConfirmRestore(parsed);
  }

  return (
    <section className="band band--tight">
      <details
        ref={ref}
        id="backup"
        className="panel"
        open={open}
        onToggle={(e) => onToggle((e.target as HTMLDetailsElement).open)}
      >
        <summary className="panel__summary">Exportar e cópia de segurança</summary>
        <p className="panel__text">
          Copia os teus registos para uma nota ou email. A cópia de segurança serve para restaurar tudo aqui, se algum dia
          for preciso.
        </p>
        <div className="btn-row">
          <button type="button" className="btn btn--ghost" onClick={() => void copy(exportText(state), 'Lista')}>
            Copiar registos (texto)
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            id="copy-backup"
            onClick={() => void copy(backupJson(state), 'Cópia de segurança').then(onBackupDone)}
          >
            Copiar cópia de segurança
          </button>
        </div>
        {fallback !== null && (
          <textarea
            className="field__input field__input--area"
            readOnly
            value={fallback}
            aria-label="Texto para copiar"
            onFocus={(e) => e.target.select()}
            autoFocus
          />
        )}
        <label className="field__label" htmlFor="restore" style={{ marginTop: 8 }}>
          Restaurar: cola aqui uma cópia de segurança
        </label>
        <textarea
          className="field__input field__input--area"
          id="restore"
          placeholder='{"app":"mealheiro-banda", ...}'
          value={pasted}
          onChange={(e) => {
            setPasted(e.target.value);
            setConfirmRestore(null);
          }}
        />
        <div className="btn-row">
          <button type="button" className={`btn btn--ghost${confirmRestore ? ' btn--danger' : ''}`} onClick={restore}>
            {confirmRestore ? `Confirmar: substituir por ${confirmRestore.sessions.length} treinos` : 'Restaurar cópia'}
          </button>
        </div>
        <p className="panel__status" role="status">
          {message}
        </p>
      </details>
    </section>
  );
});
