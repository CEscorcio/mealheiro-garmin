import { mergeForPush, fromDataFile, toDataFile } from './dataFile';
import { eur, round2, timeNow, today } from './format';
import { GitHubError, getRemote, putRemote } from './github';
import { defaultState } from './state';
import * as storage from './storage';
import type { MealheiroState } from './types';

/**
 * Estado da app e sincronização com o dados.json, fora do React.
 * Os componentes leem-no com useSyncExternalStore (ver useMealheiro).
 *
 * Regras de sincronização:
 * - ao abrir, se não houver alterações por enviar, o GitHub é a fonte da verdade;
 * - cada alteração fica marcada como «por enviar» e segue para o GitHub ~1 s depois;
 * - antes de enviar, lê o ficheiro e junta: metas e valor por treino do GitHub, treinos e compras daqui;
 * - sem token, nada é enviado e o GitHub nunca apaga alterações locais.
 */

export interface Snapshot {
  state: MealheiroState;
  syncMessage: string;
  hasToken: boolean;
  dirty: boolean;
}

const MSG = {
  offline: 'Sem internet: as alterações seguem quando voltar a ligação.',
  saving: 'A guardar no GitHub…',
  connecting: 'A ligar ao GitHub…',
  synced: 'Sincronizado com o GitHub.',
  pending: 'Há alterações por enviar para o GitHub.',
  noToken:
    'Sem token neste dispositivo: vês os dados do GitHub, mas os treinos novos ficam só aqui até juntares o token.',
  badFileOpen: 'O dados.json no GitHub tem um erro de formato. Corrige-o lá (vírgulas, aspas) e volta a abrir a app.',
  badFilePush: 'O dados.json no GitHub tem um erro de formato. Corrige-o lá antes de enviar treinos.',
  badTokenRead: 'O token do GitHub não é válido ou expirou.',
  badTokenWrite: 'O GitHub recusou o token (inválido, expirado ou sem permissão de escrita).',
  readFailed: 'Não foi possível ler os dados do GitHub agora.',
  writeFailed: 'Não foi possível enviar para o GitHub. Tenta «Sincronizar agora».',
  localFailed: 'Não foi possível guardar neste dispositivo. Faz uma cópia de segurança.',
} as const;

const online = (): boolean => typeof navigator === 'undefined' || navigator.onLine;

export class MealheiroStore {
  private state: MealheiroState;
  private message = '';
  private busy = false;
  private pushTimer: ReturnType<typeof setTimeout> | undefined;
  private listeners = new Set<() => void>();
  private snapshot: Snapshot;

  constructor() {
    this.state = storage.loadState() ?? defaultState();
    this.snapshot = this.makeSnapshot();
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  private makeSnapshot(): Snapshot {
    const hasToken = Boolean(storage.getToken());
    const dirty = storage.isDirty();
    const syncMessage = this.message || (!hasToken ? MSG.noToken : dirty ? MSG.pending : MSG.synced);
    return { state: this.state, syncMessage, hasToken, dirty };
  }

  private emit(): void {
    this.snapshot = this.makeSnapshot();
    this.listeners.forEach((fn) => fn());
  }

  private setMessage(m: string): void {
    this.message = m;
    this.emit();
  }

  /** Alteração feita nesta app: grava, marca por enviar e agenda o envio. Devolve uma mensagem de erro se não gravou. */
  update(recipe: (s: MealheiroState) => MealheiroState): string | null {
    this.state = recipe(this.state);
    const ok = storage.saveState(this.state) && storage.setDirty(true);
    this.emit();
    this.schedulePush();
    return ok ? null : MSG.localFailed;
  }

  /** Estado vindo de outro separador do mesmo browser. */
  reloadFromStorage(): void {
    const s = storage.loadState();
    if (s) {
      this.state = s;
      this.emit();
    }
  }

  setToken(token: string): void {
    storage.write(storage.KEYS.token, token.trim());
    this.setMessage(MSG.connecting);
    void this.pull(true);
  }

  clearToken(): void {
    storage.write(storage.KEYS.token, null);
    this.setMessage('');
  }

  markBackup(): void {
    storage.write(storage.KEYS.backup, JSON.stringify({ at: today(), n: this.state.sessions.length }));
    this.emit();
  }

  async pull(force = false): Promise<void> {
    if (this.busy) return;
    const token = storage.getToken();
    if (!online()) {
      this.setMessage(token && storage.isDirty() ? MSG.offline : '');
      return;
    }
    this.busy = true;
    let thenPush = false;
    try {
      const remote = await getRemote(token);
      if (storage.isDirty()) {
        if (token) thenPush = true;
        else this.setMessage('');
        return;
      }
      if (remote.text !== null) {
        const parsed = fromDataFile(remote.text);
        if (!parsed) {
          this.setMessage(MSG.badFileOpen);
          return;
        }
        this.state = parsed;
        storage.saveState(parsed);
        storage.write(storage.KEYS.sha, remote.sha);
        storage.setDirty(false);
      } else if (token) {
        thenPush = true;
        return;
      }
      this.setMessage(force ? MSG.synced : '');
    } catch (e) {
      this.setMessage(e instanceof GitHubError && e.kind === 'token' ? MSG.badTokenRead : MSG.readFailed);
    } finally {
      this.busy = false;
    }
    if (thenPush) await this.push();
  }

  private schedulePush(): void {
    if (!storage.getToken()) return;
    clearTimeout(this.pushTimer);
    this.setMessage(MSG.saving);
    this.pushTimer = setTimeout(() => void this.push(), 1200);
  }

  async push(retry = false): Promise<void> {
    const token = storage.getToken();
    if (!token) return;
    if (!online()) {
      this.setMessage(MSG.offline);
      return;
    }
    if (this.busy) {
      this.schedulePush();
      return;
    }
    this.busy = true;
    let retryAfter = false;
    try {
      const remote = await getRemote(token);
      if (remote.text !== null) {
        const parsed = fromDataFile(remote.text);
        if (!parsed) {
          this.setMessage(MSG.badFilePush);
          return;
        }
        this.state = mergeForPush(this.state, parsed);
        storage.saveState(this.state);
        this.emit();
      }
      const sessions = this.state.sessions;
      const last = sessions[sessions.length - 1];
      const total = round2(sessions.reduce((a, x) => a + x.v, 0));
      const message = last ? `Treino ${last.d} (+${eur(last.v)}) · total ${eur(total)}` : 'Atualiza dados';
      const sha = await putRemote(token, toDataFile(this.state), message, remote.sha);
      storage.write(storage.KEYS.sha, sha);
      storage.setDirty(false);
      this.setMessage(`Guardado no GitHub às ${timeNow()}.`);
    } catch (e) {
      if (e instanceof GitHubError && e.kind === 'conflict' && !retry) retryAfter = true;
      else this.setMessage(e instanceof GitHubError && e.kind === 'token' ? MSG.badTokenWrite : MSG.writeFailed);
    } finally {
      this.busy = false;
    }
    if (retryAfter) await this.push(true);
  }
}

export const store = new MealheiroStore();
