import { useRef, useState, type ChangeEvent } from 'react';
import { FILE_NAME, eur, parseText, summarize, type Data } from '../mealheiro';

interface Props {
  text: string;
  isNew: boolean;
  unsaved: boolean;
  hasSessions: boolean;
  onImport: (d: Data) => void;
  onExported: () => void;
}

/** No telemóvel abre a partilha (Dropbox / Ficheiros); no computador descarrega. */
async function exportFile(text: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([text], FILE_NAME, { type: 'text/plain' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = FILE_NAME;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return 'downloaded';
}

/** O teu ficheiro .txt: importar e exportar. */
export function FileBar({ text, isNew, unsaved, hasSessions, onImport, onExported }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<{ data: Data; name: string } | null>(null);

  const apply = (data: Data, name: string) => {
    onImport(data);
    setPending(null);
    setMessage(`Importado de ${name}: ${data.sessions.length} treinos, ${eur(summarize(data).saved)}.`);
  };

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const r = parseText(await file.text());
    if (!r.ok) return setMessage(`Não consegui importar ${file.name}. ${r.error}`);
    if (hasSessions) setPending({ data: r.data, name: file.name });
    else apply(r.data, file.name);
  };

  const exp = async () => {
    const r = await exportFile(text);
    if (r === 'cancelled') return;
    onExported();
    setMessage(`Guarda ${FILE_NAME} na Dropbox, por cima do anterior.`);
  };

  return (
    <section className="band band--tight">
      <div className={`file${unsaved ? ' file--unsaved' : ''}`}>
        <p className="file__text">
          {isNew
            ? `Importa o teu ${FILE_NAME} para continuares onde ficaste.`
            : unsaved
              ? 'Tens treinos que ainda não estão no teu ficheiro.'
              : 'O teu ficheiro está em dia.'}
        </p>
        {pending && (
          <div className="file__confirm">
            <p>
              Substituir os treinos deste telemóvel pelos {pending.data.sessions.length} de{' '}
              <b>{pending.name}</b>?
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn--danger" onClick={() => apply(pending.data, pending.name)}>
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
            Importar
          </button>
          <button
            type="button"
            className={`btn ${unsaved ? 'btn--danger' : 'btn--ghost'}`}
            disabled={!hasSessions}
            onClick={() => void exp()}
          >
            Exportar
          </button>
        </div>
        <input ref={input} type="file" accept=".txt,text/plain" hidden onChange={(e) => void pick(e)} />
        {message && (
          <p className="file__message" role="status">
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
