/**
 * PROJETO APROVAÇÃO — Worker (Hono). Serve a API em /api/*; o frontend estático é servido pelo Workers Static Assets
 * (sem consumir CPU do Worker). Plano alvo: Cloudflare Workers Free.
 */
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { sql } from 'drizzle-orm';
import type { AppEnv } from './env';
import { createDb } from './lib/db';
import { requireAuth } from './lib/auth';
import { withContest } from './lib/contest';
import { authProxy } from './lib/auth-proxy';
import { handleError, HttpError } from './lib/errors';
import { todayBR } from './lib/dates';
import { core } from './routes/core';
import { learning } from './routes/learning';
import { activity } from './routes/activity';
import { language } from './routes/language';
import { ai } from './routes/ai';
import { admin } from './routes/admin';

const app = new Hono<AppEnv>().basePath('/api');

app.use('*', secureHeaders({ xFrameOptions: 'DENY', referrerPolicy: 'strict-origin-when-cross-origin', crossOriginResourcePolicy: 'same-origin' }));
app.use('*', async (c, next) => {
  c.set('requestId', crypto.randomUUID());
  c.set('db', createDb(c.env.DATABASE_URL));
  // CSRF: a API usa Bearer token (não cookie); ainda assim rejeitamos mutações de outras origens.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const origin = c.req.header('origin');
    if (origin && origin !== new URL(c.req.url).origin && origin !== c.env.APP_ORIGIN) throw new HttpError(403, 'Origem não permitida', 'forbidden');
  }
  if (c.env.API_LIMITER) {
    const key = c.req.header('cf-connecting-ip') ?? 'local';
    const { success } = await c.env.API_LIMITER.limit({ key: `api:${key}` });
    if (!success) throw new HttpError(429, 'Muitas requisições. Aguarde alguns segundos.', 'rate_limited');
  }
  await next();
  c.header('cache-control', c.res.headers.get('cache-control') ?? 'no-store');
  // Contador próprio de requisições à API (estimativa para a Central de Custos)
  c.executionCtx.waitUntil(c.get('db').execute(sql`insert into resource_usage (provider, metric, day, value) values ('cloudflare', 'api_requests', ${todayBR()}::date, 1)
    on conflict (provider, metric, day) do update set value = resource_usage.value + 1`).then(() => undefined).catch(() => undefined));
});

app.get('/health', async (c) => {
  const r = await c.get('db').execute(sql`select 1 ok`);
  return c.json({ ok: true, db: (r.rows[0] as { ok: number }).ok === 1, ai: Boolean(c.env.OPENAI_API_KEY), time: new Date().toISOString() });
});
app.all('/auth/*', authProxy);

app.use('*', requireAuth);
app.use('*', withContest);
app.route('/', core);
app.route('/', learning);
app.route('/', activity);
app.route('/', language);
app.route('/ai', ai);
app.route('/admin', admin);

app.notFound((c) => c.json({ error: 'Rota não encontrada' }, 404));
app.onError(handleError);

export default app;
