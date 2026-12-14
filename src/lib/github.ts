/** Leitura e escrita do dados.json através da API de conteúdos do GitHub. */

export const REPO = 'CEscorcio/mealheiro-garmin';
export const BRANCH = 'main';
export const FILE = 'dados.json';
const API = `https://api.github.com/repos/${REPO}/contents/${FILE}`;

export const fileUrl = `https://github.com/${REPO}/blob/${BRANCH}/${FILE}`;

export class GitHubError extends Error {
  constructor(
    public readonly kind: 'token' | 'conflict' | 'http',
    public readonly status?: number,
  ) {
    super(kind === 'http' ? `http ${status}` : kind);
  }
}

export function encodeBase64(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

export function decodeBase64(s: string): string {
  const bin = atob(s.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

const headers = (token: string): Record<string, string> => {
  const h: Record<string, string> = { Accept: 'application/vnd.github+json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
};

export interface RemoteFile {
  sha: string | null;
  text: string | null;
}

/** Lê o ficheiro. Sem token também funciona, porque o repositório é público. */
export async function getRemote(token: string): Promise<RemoteFile> {
  const r = await fetch(`${API}?ref=${BRANCH}&t=${Date.now()}`, {
    headers: headers(token),
    cache: 'no-store',
  });
  if (r.status === 404) return { sha: null, text: null };
  if (r.status === 401) throw new GitHubError('token', 401);
  if (!r.ok) throw new GitHubError('http', r.status);
  const j = (await r.json()) as { sha: string; content?: string };
  return { sha: j.sha, text: decodeBase64(j.content ?? '') };
}

/** Escreve o ficheiro num commit. Devolve o novo sha. */
export async function putRemote(
  token: string,
  text: string,
  message: string,
  sha: string | null,
): Promise<string | null> {
  const body: Record<string, string> = { message, content: encodeBase64(text), branch: BRANCH };
  if (sha) body.sha = sha;
  const r = await fetch(API, {
    method: 'PUT',
    headers: { ...headers(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (r.status === 409 || r.status === 422) throw new GitHubError('conflict', r.status);
  if (r.status === 401 || r.status === 403) throw new GitHubError('token', r.status);
  if (!r.ok) throw new GitHubError('http', r.status);
  const j = (await r.json()) as { content?: { sha?: string } };
  return j.content?.sha ?? null;
}
