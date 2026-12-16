import { useState, type FormEvent } from 'react';
import { FileBar } from './components/FileBar';
import { GoalStrap } from './components/GoalStrap';
import { eur, shortDate, summarize, today } from './mealheiro';
import { useMealheiro } from './useMealheiro';

export function App() {
  const m = useMealheiro();
  const { data, summary: c } = m;
  const [d, setD] = useState(today());
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');
  const [removing, setRemoving] = useState<number | null>(null);

  const add = (e: FormEvent) => {
    e.preventDefault();
    m.addSession(d || today(), note);
    const after = summarize({ ...data, sessions: [...data.sessions, { d, v: data.per, note }] });
    const done = after.goals.find((g) => g.reached && !c.goals[g.index]?.reached);
    setStatus(
      done
        ? `${done.name}: dinheiro completo!`
        : after.current
          ? `+${eur(data.per)} · faltam ${eur(after.current.left)} para ${after.current.name}`
          : 'Tudo pago!',
    );
    setNote('');
    setD(today());
  };

  const log = data.sessions.map((s, i) => ({ s, i })).sort((a, b) => b.s.d.localeCompare(a.s.d) || b.i - a.i);

  return (
    <main>
      <header className="band">
        <h1 className="hero__title">
          {c.ready ? (
            <>
              Já podes comprar: <em>{c.ready.name}</em>
            </>
          ) : c.current ? (
            <>
              <span className="nums">{eur(c.saved)}</span> de <span className="nums">{eur(c.total)}</span>
            </>
          ) : (
            <>Tudo pago!</>
          )}
        </h1>
        <p className="hero__sub">
          {eur(data.per)} por cada treino de reforço muscular. As metas enchem por ordem.
        </p>
      </header>

      <section className="goals" aria-label="Metas">
        {c.goals.map((g) => (
          <GoalStrap key={g.index} goal={g} per={data.per} />
        ))}
      </section>

      <section className="band">
        <form className="add" onSubmit={add}>
          <button className="btn btn--primary" type="submit">
            + Treino feito · {eur(data.per)}
          </button>
          <details className="add__more">
            <summary>Outro dia ou nota</summary>
            <div className="add__fields">
              <label className="field">
                <span className="field__label">Data</span>
                <input className="field__input" type="date" value={d} max={today()} onChange={(e) => setD(e.target.value)} />
              </label>
              <label className="field">
                <span className="field__label">Nota</span>
                <input
                  className="field__input"
                  maxLength={80}
                  placeholder="Ex.: pernas e core"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </div>
          </details>
          <p className="status" role="status">
            {m.saveFailed ? 'Não foi possível guardar neste telemóvel: exporta o ficheiro.' : status}
          </p>
        </form>
      </section>

      <FileBar
        text={m.text}
        isNew={m.isNew}
        unsaved={m.unsaved}
        hasSessions={data.sessions.length > 0}
        onImport={m.importData}
        onExported={m.markExported}
      />

      <section className="band">
        <h2 className="section-title">Treinos ({data.sessions.length})</h2>
        {log.length === 0 ? (
          <p className="empty">Ainda sem treinos.</p>
        ) : (
          <ul className="log">
            {log.map(({ s, i }) => (
              <li className="log__item" key={i}>
                <span>
                  <b>{shortDate(s.d)}</b>
                  {s.note && <span className="log__note"> · {s.note}</span>}
                </span>
                <span className="nums">+{eur(s.v)}</span>
                <button
                  type="button"
                  className={`btn log__remove${removing === i ? ' btn--danger' : ''}`}
                  onClick={() => {
                    if (removing !== i) return setRemoving(i);
                    m.removeSession(i);
                    setRemoving(null);
                    setStatus('Treino removido.');
                  }}
                >
                  {removing === i ? 'Confirmar' : 'Remover'}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">
          <a href={`${import.meta.env.BASE_URL}exemplo-mealheiro.txt`} target="_blank" rel="noreferrer">
            Ver ficheiro de exemplo
          </a>
        </p>
      </section>
    </main>
  );
}
