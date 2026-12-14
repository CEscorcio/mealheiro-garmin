import { useState } from 'react';
import { FilePanel } from './components/FilePanel';
import { GoalStrap } from './components/GoalStrap';
import { InstallHint } from './components/InstallHint';
import { ReadyBanner } from './components/ReadyBanner';
import { SessionForm } from './components/SessionForm';
import { SessionLog } from './components/SessionLog';
import { StatsGrid } from './components/StatsGrid';
import { useMealheiro } from './hooks/useMealheiro';
import { summarize } from './lib/calc';
import { eur, today } from './lib/format';

export function App() {
  const { state, empty, unsaved, summary: c, actions } = useMealheiro();
  const [status, setStatus] = useState('');

  const addSession = (d: string, note: string) => {
    const err = actions.addSession(d, note);
    const after = summarize({ ...state, sessions: [...state.sessions, { d, note, v: state.per }] });
    const hit = after.goals.find((g) => g.reached && !c.goals[g.index]?.reached);
    setStatus(
      err ??
        (hit
          ? `${hit.name}: dinheiro completo!`
          : after.current
            ? `+${eur(after.per)} · ${after.current.name}: faltam ${eur(after.current.left)}`
            : 'Tudo pago!'),
    );
  };

  const title = c.ready ? (
    <>
      Já podes comprar: <em>{c.ready.name}</em>
    </>
  ) : !c.current ? (
    <>
      Tudo pago: <em>{eur(c.total)}</em> em treinos
    </>
  ) : (
    <>
      <span className="nums">{eur(c.saved)}</span> de <span className="nums">{eur(c.total)}</span> · a seguir:{' '}
      {c.current.name}
    </>
  );

  return (
    <main>
      <section className="band">
        <div className="band__inner">
          <h1 className="hero__title">{title}</h1>
          <p className="hero__sub">
            Cada treino de reforço muscular põe <b className="nums">{eur(c.per)}</b> no mealheiro. O dinheiro enche as
            metas por ordem: primeiro {c.goals.map((g) => g.name).join(', depois ')}.
          </p>
        </div>
      </section>

      <section className="goals" aria-label="Progresso das metas">
        {c.goals.map((g) => (
          <GoalStrap key={`${g.index}-${g.name}`} goal={g} per={c.per} />
        ))}
      </section>

      {c.ready && (
        <ReadyBanner
          key={c.ready.index}
          goal={c.ready}
          moreGoalsLeft={c.goals.some((g) => !g.reached)}
          onBought={() => {
            const name = c.ready!.name;
            actions.markBought(c.ready!.index, today());
            setStatus(`Parabéns pela compra: ${name}!`);
          }}
        />
      )}

      <section className="band">
        <SessionForm per={c.per} status={status} onAdd={addSession} />
      </section>

      <FilePanel
        state={state}
        empty={empty}
        unsaved={unsaved}
        onImport={actions.importState}
        onExported={actions.markExported}
      />

      <StatsGrid summary={c} />
      <SessionLog
        sessions={state.sessions}
        onRemove={(i) => setStatus(actions.removeSession(i) ?? 'Treino removido.')}
      />
      <section className="band band--tight">
        <InstallHint />
      </section>
    </main>
  );
}
