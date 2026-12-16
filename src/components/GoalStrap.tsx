import { eur, longDate, shortDate, type GoalProgress } from '../mealheiro';

/** Uma meta desenhada como correia. No máximo 50 segmentos, para continuar legível no telemóvel. */
export function GoalStrap({ goal: g, per }: { goal: GoalProgress; per: number }) {
  const segments = Math.min(g.need, 50);
  const lit = Math.floor((g.alloc / g.price) * segments + 1e-9);
  const mid = Math.ceil(segments / 2);
  const pct = Math.round((g.alloc / g.price) * 100);
  const segmentValue = g.need > 50 ? `cerca de ${eur(Math.round((g.price / segments) * 100) / 100)}` : eur(per);

  const half = (from: number, to: number) =>
    Array.from({ length: to - from }, (_, k) => {
      const on = from + k < lit;
      return <i key={k} className={`goal__segment${on ? (g.reached ? ' goal__segment--paid' : ' goal__segment--on') : ''}`} />;
    });

  const status = g.bought
    ? `Comprado a ${shortDate(g.bought)}`
    : g.reached
      ? 'Já podes comprar'
      : g.eta
        ? `Previsão: ≈ ${longDate(g.eta)}`
        : `Faltam ${eur(g.left)}`;

  return (
    <div className={`goal goal--${g.kind}${g.reached ? ' goal--paid' : ''}`}>
      <div className="goal__head">
        <span className="goal__name">{g.name}</span>
        <span className="nums">
          {eur(g.alloc)} de {eur(g.price)}
        </span>
      </div>
      <div className="goal__strap" role="img" aria-label={`${g.name}: ${pct}%`}>
        <div className="goal__half goal__half--left">{half(0, mid)}</div>
        <div className="goal__pod">
          <div>
            <div className="goal__pct nums">{pct}%</div>
            <small className="goal__pod-label">
              {g.bought ? 'comprado' : g.reached ? 'pago' : `faltam ${Math.ceil(g.left / per)} treinos`}
            </small>
          </div>
        </div>
        <div className="goal__half goal__half--right">{half(mid, segments)}</div>
      </div>
      <div className="goal__foot">
        <span>Cada segmento vale {segmentValue}</span>
        <span>{status}</span>
      </div>
    </div>
  );
}
