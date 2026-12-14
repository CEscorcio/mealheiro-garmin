import { eur, longDate } from '../lib/format';
import type { Summary } from '../lib/types';

export function StatsGrid({ summary: c }: { summary: Summary }) {
  const last = c.goals[c.goals.length - 1];
  const allDone = !c.current;
  const eta = last?.eta ?? null;
  const perWeek = (c.rate * 7).toLocaleString('pt-PT', { maximumFractionDigits: 1 });

  return (
    <section className="band band--tight">
      <div className="stats">
        <div className="stat">
          <div className="stat__value nums">{eur(c.saved)}</div>
          <span className="stat__label">Poupado no total</span>
        </div>
        <div className="stat">
          <div className="stat__value nums">{eur(c.left)}</div>
          <span className="stat__label">Falta para tudo</span>
        </div>
        <div className="stat">
          <div className="stat__value nums">
            {c.count} <small className="stat__of">/ {Math.ceil(c.total / c.per)}</small>
          </div>
          <span className="stat__label">Treinos feitos</span>
        </div>
        <div className="stat">
          <div className={`stat__value${eta ? ' nums' : ' stat__value--small'}`}>
            {allDone ? 'Concluído' : eta ? `≈ ${longDate(eta)}` : 'Regista 2 treinos'}
          </div>
          <span className="stat__label">
            {allDone ? 'Todas as metas pagas' : eta ? `Tudo pago, a ${perWeek} treinos/semana` : 'para veres a previsão'}
          </span>
        </div>
      </div>
    </section>
  );
}
