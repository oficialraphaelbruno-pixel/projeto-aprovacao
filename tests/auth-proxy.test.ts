/** Proxy de autenticação contra o Neon Managed Better Auth REAL (branch production) + bloqueio de força bruta (branch dev). */
import 'dotenv/config';
import { describe, it, expect, beforeAll } from 'vitest';
import { neonConfig } from '@neondatabase/serverless';
neonConfig.fetchEndpoint = (host) => `https://${host}/sql`;
const DB = process.env.TEST_DATABASE_URL; const AUTH = process.env.NEON_AUTH_URL_TEST ?? 'https://ep-billowing-sun-b652eyto.neonauth.c-2.sa-east-1.aws.neon.tech/aprovacao/auth';
const run = DB ? describe : describe.skip;
run('proxy /api/auth', () => {
  let app: typeof import('../worker/index').default;
  const env = { DATABASE_URL: DB!, NEON_AUTH_URL: AUTH, ASSETS: {} as Fetcher };
  const waits: Promise<unknown>[] = [];
  const ctx = { waitUntil: (p: Promise<unknown>) => { waits.push(p); }, passThroughOnException() {}, props: {} } as unknown as ExecutionContext;
  const email = `bruteforce-${Date.now()}@projeto-aprovacao.test`;
  const login = async () => { const r = await app.fetch(new Request('https://projeto-aprovacao.projeto-aprovacao.workers.dev/api/auth/sign-in/email', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://projeto-aprovacao.projeto-aprovacao.workers.dev', 'cf-connecting-ip': `10.0.0.${Date.now() % 200}` }, body: JSON.stringify({ email, password: 'senha-errada-123' }) }), env, ctx); await Promise.all(waits.splice(0)); return r; };
  beforeAll(async () => { app = (await import('../worker/index')).default; });
  it('rotas fora da lista permitida são bloqueadas (ex.: cadastro)', async () => {
    const r = await app.fetch(new Request('http://localhost/api/auth/sign-up/email', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }), env, ctx);
    expect(r.status).toBe(404);
  });
  it('senha errada → 401 do provedor; após 5 falhas → 429 sem consultar o provedor', async () => {
    const first = await login(); expect(first.status).toBe(401);
    for (let i = 0; i < 4; i++) await login();
    const blocked = await login(); expect(blocked.status).toBe(429);
  });
  it('get-session sem cookie não retorna JWT', async () => {
    const r = await app.fetch(new Request('http://localhost/api/auth/get-session', { headers: { origin: 'http://localhost' } }), env, ctx);
    expect(r.headers.get('set-auth-jwt')).toBeNull();
  });
});
