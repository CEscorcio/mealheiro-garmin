import { useState, type FormEvent } from 'react';
import { BRANCH, FILE, REPO, fileUrl } from '../lib/github';

interface Props {
  hasToken: boolean;
  open: boolean;
  onToggle: (open: boolean) => void;
  onSaveToken: (t: string) => void;
  onClearToken: () => void;
  onSyncNow: () => void;
}

export function GitHubPanel({ hasToken, open, onToggle, onSaveToken, onClearToken, onSyncNow }: Props) {
  const [token, setToken] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;
    onSaveToken(token);
    setToken('');
  };

  return (
    <section className="band band--tight">
      <details className="panel" open={open} onToggle={(e) => onToggle((e.target as HTMLDetailsElement).open)}>
        <summary className="panel__summary">Ligação ao GitHub ({FILE})</summary>
        <p className="panel__text">
          Cada treino é escrito em <a href={fileUrl}>{FILE}</a> no repositório {REPO} ({BRANCH}), com o dia e o valor.
          Assim os dados ficam guardados lá e aparecem em qualquer dispositivo. As metas (nome, preço, ordem) e o valor por
          treino mudam-se nesse ficheiro, diretamente no GitHub.
        </p>
        <form onSubmit={submit} style={{ paddingTop: 8 }}>
          <label className="field__label" htmlFor="tok">
            Token do GitHub (Contents: read and write, só neste repositório)
          </label>
          <input
            className="field__input"
            id="tok"
            type="password"
            autoComplete="off"
            placeholder={hasToken ? '•••••• guardado neste dispositivo' : 'github_pat_…'}
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <div className="btn-row">
            <button className="btn btn--ghost" type="submit">
              Guardar token
            </button>
            {hasToken && (
              <>
                <button className="btn btn--ghost" type="button" onClick={onClearToken}>
                  Apagar token deste dispositivo
                </button>
                <button className="btn btn--ghost" type="button" onClick={onSyncNow}>
                  Sincronizar agora
                </button>
              </>
            )}
          </div>
        </form>
      </details>
    </section>
  );
}
