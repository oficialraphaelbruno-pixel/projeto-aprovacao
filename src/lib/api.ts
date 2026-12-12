import { getToken } from './auth';
import { getActiveContest } from './contest';

export class ApiError extends Error { constructor(public status: number, message: string, public code?: string) { super(message); } }

/** Cliente da API: injeta o JWT, renova uma vez em 401 e normaliza erros. */
export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const doFetch = async (force: boolean) => {
    const token = await getToken(force);
    const headers = new Headers(init.headers);
    if (token) headers.set('authorization', `Bearer ${token}`);
    const contest = getActiveContest(); if (contest) headers.set('x-contest', contest);
    if (init.json !== undefined) headers.set('content-type', 'application/json');
    return fetch(`/api${path}`, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body });
  };
  let r = await doFetch(false);
  if (r.status === 401) r = await doFetch(true);
  if (!r.ok) {
    const body = await r.json().catch(() => ({})) as { error?: string; code?: string };
    throw new ApiError(r.status, body.error ?? `Erro ${r.status}`, body.code);
  }
  return r.json() as Promise<T>;
}

export const post = <T = unknown>(path: string, json?: unknown) => api<T>(path, { method: 'POST', json: json ?? {} });
export const put = <T = unknown>(path: string, json?: unknown) => api<T>(path, { method: 'PUT', json: json ?? {} });
export const del = <T = unknown>(path: string) => api<T>(path, { method: 'DELETE' });

/** Consome um endpoint SSE via fetch (POST com corpo), entregando eventos nomeados. */
export async function streamSSE(path: string, json: unknown, onEvent: (event: string, data: unknown) => void, signal?: AbortSignal) {
  const token = await getToken();
  const r = await fetch(`/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(getActiveContest() ? { 'x-contest': getActiveContest()! } : {}) }, body: JSON.stringify(json), signal });
  if (!r.ok || !r.body) { const b = await r.json().catch(() => ({})) as { error?: string; code?: string }; throw new ApiError(r.status, b.error ?? 'Falha na conexão', b.code); }
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const raw = buf.slice(0, i); buf = buf.slice(i + 2);
      let event = 'message'; const data: string[] = [];
      for (const line of raw.split('\n')) { if (line.startsWith('event:')) event = line.slice(6).trim(); else if (line.startsWith('data:')) data.push(line.slice(5).trimStart()); }
      if (data.length) { try { onEvent(event, JSON.parse(data.join('\n'))); } catch { onEvent(event, data.join('\n')); } }
    }
  }
}
