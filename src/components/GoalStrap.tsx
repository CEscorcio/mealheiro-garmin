import { strapSegments } from '../lib/calc';
import { eur, longDate, shortDate } from '../lib/format';
import type { GoalProgress } from '../lib/types';

interface Props {
  goal: GoalProgress;
  per: number;
}

/** Uma meta desenhada como correia: cada segmento preenchido é dinheiro já junto. */
export function GoalStrap({ goal: g, per }: Props) {
  const { segments, lit, perSegment } = strapSegments(g);
  const mid = Math.ceil(segments / 2);
  const pct = Math.round((g.alloc / g.price) * 100);
  const capped = g.need > 50;

  const segmentClass = (i: number) =>
    'goal__segment' + (i < lit ? (g.reached ? ' goal__segment--paid' : ' goal__segment--on') : '');
  const range = (from: number, to: number) =>
    Array.from({ length: to - from }, (_, k) => <i key={from + k} className={segmentClass(from + k)} />);

  const tag = g.bought ? (
    <span className="goal__tag goal__tag--ok">Comprado</span>
  ) : g.reached ? (
    <span className="goal__tag goal__tag--ok">Dinheiro completo</span>
  ) : g.alloc > 0 ? (
    <span className="goal__tag goal__tag--now">A encher</span>
  ) : null;

  const footRight = g.bought
    ? `Comprado a ${shortDate(g.bought)}`
    : g.reached
      ? 'Já podes comprar'
      : g.eta
        ? `Previsão: ≈ ${longDate(g.eta)}`
        : `Faltam ${eur(g.left)}`;

  return (
    <div className={`goal goal--${g.kind}${g.reached ? ' goal--paid' : ''}`}>
      <div className="goal__head">
        <span>
          <span className="goal__name">{g.name}</span>
          {tag}
        </span>
        <span className="nums">
          {eur(g.alloc)} de {eur(g.price)}
        </span>
      </div>
      <div className="goal__strap" role="img" aria-label={`${g.name}: ${pct}%`}>
        <div className="goal__half goal__half--left">{range(0, mid)}</div>
        <div className="goal__pod">
          <div>
            <div className="goal__pct nums">{pct}%</div>
            <small className="goal__pod-label">
              {g.reached ? (g.bought ? 'comprado' : 'pago') : `faltam ${Math.ceil(g.left / per)} treinos`}
            </small>
          </div>
        </div>
        <div className="goal__half goal__half--right">{range(mid, segments)}</div>
      </div>
      <div className="goal__foot">
        <span>
          Cada segmento vale {capped ? 'cerca de ' : ''}
          {eur(capped ? perSegment : per)}
        </span>
        <span>{footRight}</span>
      </div>
    </div>
  );
}
