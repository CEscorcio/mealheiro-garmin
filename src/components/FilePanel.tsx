import { useRef, useState, type ChangeEvent } from 'react';
import { summarize } from '../lib/calc';
import { exportFile, readFile } from '../lib/fileIO';
import { eur } from '../lib/format';
import { FILE_NAME, fromText, toText } from '../lib/textFile';
import type { MealheiroState } from '../lib/types';

interface Props {
  state: MealheiroState;
  empty: boolean;
  unsaved: boolean;
  onImport: (s: MealheiroState) => string | null;
  onExported: () => void;
}

const EXAMPLE_URL = `${import.meta.env.BASE_URL}exemplo-mealheiro.txt`;

/** O teu ficheiro .txt (por exemplo na Dropbox): importar para a app e exportar de volta. */
export function FilePanel({ state, empty, unsaved, onImport, onExported }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<{ state: MealheiroState; name: string } | null>(null);

  async function onPick(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = fromText(await readFile(file));
    if (!result.ok) {
      setPending(null);
      setMessage(`Não consegui importar ${file.name}. ${result.error}`);
      return;
    }
    if (empty || state.sessions.length === 0) apply(result.state, file.name);
    else setPending({ state: result.state, name: file.name });
  }

  function apply(next: MealheiroState, name: string): void {
    const c = summarize(next);
    const err = onImport(next);
    setPending(null);
    setMessage(err ?? `Importado de ${name}: ${c.count} treinos, ${eur(c.saved)}.`);
  }

  async function onExport(): Promise<void> {
    const r = await exportFile(toText(state));
    if (r === 'cancelled') return;
    onExported();
    setMessage(
      r === 'shared'
        ? `Exportado. Guarda-o como ${FILE_NAME} na Dropbox, substituindo o anterior.`
        : `Descarregado ${FILE_NAME}. Põe-no na Dropbox, substituindo o anterior.`,
    );
  }

  const incoming = pending ? summarize(pending.state) : null;

  return (
    <section className="band band--tight">
      <div className={`file${unsaved ? ' file--unsaved' : ''}`}>
        <div className="file__head">
          <h2 className="file__title">O teu ficheiro</h2>
          <span className={`file__badge${unsaved ? ' file__badge--warn' : ''}`}>
            {empty ? 'Ainda sem dados' : unsaved ? 'Alterações por exportar' : 'Tudo exportado'}
          </span>
        </div>
        <p className="file__text">
          {empty
            ? `Importa o teu ${FILE_NAME} da Dropbox para continuares onde ficaste, ou começa a registar treinos.`
            : unsaved
              ? `Há treinos que ainda não estão no teu ficheiro. Exporta e guarda-o na Dropbox por cima do anterior.`
              : 'Os dados deste dispositivo são iguais ao último ficheiro que importaste ou exportaste.'}
        </p>

        {pending && incoming && (
          <div className="file__confirm" role="alertdialog" aria-label="Confirmar importação">
            <p>
              <b>{pending.name}</b> tem {incoming.count} treinos ({eur(incoming.saved)}). Substituir os dados deste
              dispositivo ({state.sessions.length} treinos)?
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn--danger" onClick={() => apply(pending.state, pending.name)}>
                Substituir
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setPending(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}

        <div className="btn-row">
          <button type="button" className="btn btn--ghost" onClick={() => input.current?.click()}>
            Importar ficheiro
          </button>
          <button
            type="button"
            className={`btn ${unsaved ? 'btn--danger' : 'btn--ghost'}`}
            onClick={() => void onExport()}
            disabled={empty}
          >
            Exportar ficheiro
          </button>
          <a className="btn btn--ghost btn--link" href={EXAMPLE_URL} target="_blank" rel="noreferrer">
            Ver exemplo
          </a>
        </div>
        <input
          ref={input}
          type="file"
          accept=".txt,text/plain,.json,application/json"
          hidden
          onChange={(e) => void onPick(e)}
        />
        <p className="panel__status" role="status">
          {message}
        </p>
      </div>
    </section>
  );
}
