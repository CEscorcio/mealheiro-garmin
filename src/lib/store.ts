import { defaultState } from './state';
import * as storage from './storage';
import { toText } from './textFile';
import type { MealheiroState } from './types';

/**
 * Estado da app fora do React (lido com useSyncExternalStore).
 * Os dados vivem neste dispositivo e no teu ficheiro .txt: importas e exportas quando quiseres.
 * «unsaved» indica que há alterações desde o último ficheiro exportado ou importado.
 */

export interface Snapshot {
  state: MealheiroState;
  /** true se ainda não há dados (nem importados nem registados). */
  empty: boolean;
  unsaved: boolean;
}

export class MealheiroStore {
  private state: MealheiroState;
  private empty: boolean;
  private listeners = new Set<() => void>();
  private snapshot: Snapshot;

  constructor() {
    storage.forgetLegacyKeys();
    const saved = storage.loadState();
    this.state = saved ?? defaultState();
    this.empty = !saved;
    this.snapshot = this.makeSnapshot();
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  private makeSnapshot(): Snapshot {
    const last = storage.read(storage.KEYS.exported);
    const unsaved = !this.empty && this.state.sessions.length > 0 && last !== toText(this.state);
    return { state: this.state, empty: this.empty, unsaved };
  }

  private emit(): void {
    this.snapshot = this.makeSnapshot();
    this.listeners.forEach((fn) => fn());
  }

  /** Alteração feita na app. Devolve uma mensagem de erro se não conseguiu gravar no dispositivo. */
  update(recipe: (s: MealheiroState) => MealheiroState): string | null {
    this.state = recipe(this.state);
    this.empty = false;
    const ok = storage.saveState(this.state);
    this.emit();
    return ok ? null : 'Não foi possível guardar neste dispositivo. Exporta o ficheiro para não perderes os dados.';
  }

  /** Substitui tudo pelo conteúdo de um ficheiro importado (fica marcado como já exportado). */
  importState(s: MealheiroState): string | null {
    storage.write(storage.KEYS.exported, toText(s));
    return this.update(() => s);
  }

  /** Depois de exportar com sucesso. */
  markExported(): void {
    storage.write(storage.KEYS.exported, toText(this.state));
    this.emit();
  }

  reloadFromStorage(): void {
    const s = storage.loadState();
    if (s) {
      this.state = s;
      this.empty = false;
      this.emit();
    }
  }
}

export const store = new MealheiroStore();
