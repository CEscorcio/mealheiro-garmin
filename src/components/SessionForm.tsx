import { useState, type FormEvent } from 'react';
import { eur, today } from '../lib/format';
import type { IsoDate } from '../lib/types';

interface Props {
  per: number;
  status: string;
  onAdd: (d: IsoDate, note: string) => void;
}

export function SessionForm({ per, status, onAdd }: Props) {
  const max = today();
  const [day, setDay] = useState<IsoDate>(max);
  const [note, setNote] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onAdd(day || today(), note);
    setNote('');
  };

  return (
    <>
      <form className="session-form" onSubmit={submit}>
        <div className="session-form__fields">
          <div>
            <label className="field__label" htmlFor="d">
              Data do treino
            </label>
            <input
              className="field__input"
              type="date"
              id="d"
              value={day}
              max={max}
              required
              onChange={(e) => setDay(e.target.value)}
            />
          </div>
          <div>
            <label className="field__label" htmlFor="nt">
              Nota (opcional)
            </label>
            <input
              className="field__input"
              id="nt"
              maxLength={80}
              placeholder="Ex.: pernas e core, 45 min"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <button className="btn btn--primary" type="submit">
          + Fiz reforço muscular · {eur(per)}
        </button>
      </form>
      <p className="status" role="status">
        {status}
      </p>
    </>
  );
}
