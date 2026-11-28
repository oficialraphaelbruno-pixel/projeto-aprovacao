import type { Context } from 'hono';
import { ZodError } from 'zod';
import type { AppEnv } from '../env';

export class HttpError extends Error {
  constructor(public status: number, message: string, public code = 'error') { super(message); }
}
export const badRequest = (m: string) => new HttpError(400, m, 'bad_request');
export const notFound = (m = 'Não encontrado') => new HttpError(404, m, 'not_found');
export const forbidden = (m = 'Acesso negado') => new HttpError(403, m, 'forbidden');

/** Tratamento centralizado: nunca vaza stack/segredos para o cliente; registra em system_errors. */
export async function handleError(err: Error, c: Context<AppEnv>) {
  if (err instanceof HttpError) return c.json({ error: err.message, code: err.code }, err.status as 400);
  if (err instanceof ZodError) return c.json({ error: 'Dados inválidos', code: 'validation', issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) }, 400);
  console.error('[unhandled]', c.req.path, err);
  try {
    const db = c.get('db');
    if (db) {
      const { systemErrors } = await import('../../database/schema');
      c.executionCtx.waitUntil(db.insert(systemErrors).values({ route: c.req.path, message: String(err.message).slice(0, 500), stack: String(err.stack ?? '').slice(0, 2000) }).then(() => undefined).catch(() => undefined));
    }
  } catch { /* noop */ }
  return c.json({ error: 'Erro interno. Tente novamente.', code: 'internal', requestId: c.get('requestId') }, 500);
}
