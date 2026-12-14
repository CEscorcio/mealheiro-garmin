import { useState } from 'react';
import { eur } from '../lib/format';
import type { GoalProgress } from '../lib/types';

interface Props {
  goal: GoalProgress;
  moreGoalsLeft: boolean;
  onBought: () => void;
}

export function ReadyBanner({ goal, moreGoalsLeft, onBought }: Props) {
  const [confirming, setConfirming] = useState(false);
  return (
    <section className="band" style={{ paddingBottom: 0 }}>
      <div className="win">
        <div>
          <h2 className="win__title">{goal.name}: dinheiro completo!</h2>
          <p className="win__text">
            Os {eur(goal.price)} estão juntos. Já podes ir comprar; depois marca aqui
            {moreGoalsLeft ? '; os treinos seguintes continuam a encher a próxima meta' : ''}.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--dark"
          onClick={() => (confirming ? onBought() : setConfirming(true))}
        >
          {confirming ? 'Confirmar compra' : 'Já comprei'}
        </button>
      </div>
    </section>
  );
}
