import { useRef, useState } from 'react';
import { BackupPanel } from './components/BackupPanel';
import { GitHubPanel } from './components/GitHubPanel';
import { GoalStrap } from './components/GoalStrap';
import { InstallHint } from './components/InstallHint';
import { ReadyBanner } from './components/ReadyBanner';
import { SessionForm } from './components/SessionForm';
import { SessionLog } from './components/SessionLog';
import { StatsGrid } from './components/StatsGrid';
import { useMealheiro } from './hooks/useMealheiro';
import { eur, today } from './lib/format';
import { summarize } from './lib/calc';
import { loadBackupInfo } from './lib/storage';

export function App() {
  const { state, summary: c, syncMessage, hasToken, actions } = useMealheiro();
  const [status, setStatus] = useState('');
  const [backupOpen, setBackupOpen] = useState(false);
  const [githubOpen, setGithubOpen] = useState(false);
  const backupRef = useRef<HTMLDetailsElement>(null);

  const addSession = (d: string, note: string) => {
    const before = c;
    const err = actions.addSession(d, note);
    const after = summarize({ ...state, sessions: [...state.sessions, { d, note, v: state.per }] });
    const hit = after.goals.find((g) => g.reached && !before.goals[g.index]?.reached);
    setStatus(
      err ??
        (hit
          ? `${hit.name}: dinheiro completo!`
          : after.current
            ? `+${eur(after.per)} · ${after.current.name}: faltam ${eur(after.current.left)}`
            : 'Tudo pago!'),
    );
  };

  const backup = loadBackupInfo();
  const sinceBackup = c.count - (backup?.n ?? 0);
  const showReminder = c.count >= 3 && (!backup || sinceBackup >= 10);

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
        {showReminder && (
          <div className="remind">
            <span>
              {backup
                ? `Tens ${sinceBackup} treinos novos desde a última cópia de segurança.`
                : 'Ainda não fizeste nenhuma cópia de segurança.'}{' '}
              {hasToken ? 'Os dados também estão no GitHub, mas uma cópia extra não faz mal.' : 'Os dados só existem neste dispositivo.'}
            </span>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setBackupOpen(true);
                requestAnimationFrame(() => {
                  backupRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  document.getElementById('copy-backup')?.focus();
                });
              }}
            >
              Fazer cópia agora
            </button>
          </div>
        )}
        <SessionForm per={c.per} status={status} onAdd={addSession} />
      </section>

      <StatsGrid summary={c} />
      <SessionLog
        sessions={state.sessions}
        onRemove={(i) => setStatus(actions.removeSession(i) ?? 'Treino removido.')}
      />
      <BackupPanel
        ref={backupRef}
        state={state}
        open={backupOpen}
        onToggle={setBackupOpen}
        onBackupDone={actions.markBackup}
        onRestore={(s) => setStatus(actions.restore(s) ?? 'Dados restaurados a partir da cópia de segurança.')}
      />
      <GitHubPanel
        hasToken={hasToken}
        open={githubOpen}
        onToggle={setGithubOpen}
        onSaveToken={actions.setToken}
        onClearToken={actions.clearToken}
        onSyncNow={actions.syncNow}
      />
      <section className="band band--tight">
        <p className="hint" role="status">
          {syncMessage}
        </p>
        <InstallHint />
      </section>
    </main>
  );
}
