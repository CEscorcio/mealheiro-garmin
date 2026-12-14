import { useState } from 'react';
import { eur, shortDate } from '../lib/format';
import type { Session } from '../lib/types';

interface Props {
  sessions: Session[];
  onRemove: (index: number) => void;
}

/** Treinos do mais recente para o mais antigo. Remover pede um segundo toque. */
export function SessionLog({ sessions, onRemove }: Props) {
  const [pending, setPending] = useState<number | null>(null);
  const sorted = sessions
    .map((s, index) => ({ ...s, index }))
    .sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.index - a.index));

  return (
    <section className="band band--tight">
      <div className="band__inner">
        <h2 className="section-title">Treinos registados</h2>
        {sorted.length === 0 ? (
          <p className="empty">Ainda não há treinos. O primeiro reforço muscular preenche o primeiro segmento da cinta.</p>
        ) : (
          <ul className="log">
            {sorted.map((s, k) => (
              <li className="log__item" key={`${s.index}-${s.d}`}>
                <span className="log__num nums">#{sorted.length - k}</span>
                <span>
                  <b>{shortDate(s.d)}</b>
                  {s.note && <span className="log__note"> · {s.note}</span>}
                </span>
                <span className="log__value nums">+{eur(s.v)}</span>
                <button
                  type="button"
                  className={`btn log__remove${pending === s.index ? ' btn--danger' : ''}`}
                  onClick={() => {
                    if (pending === s.index) {
                      setPending(null);
                      onRemove(s.index);
                    } else setPending(s.index);
                  }}
                >
                  {pending === s.index ? 'Confirmar' : 'Remover'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
