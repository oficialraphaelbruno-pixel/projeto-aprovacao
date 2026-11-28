/**
 * Proxy same-origin para o Neon Managed Better Auth.
 * Motivo: Safari/ITP bloqueia cookies de terceiros; com o proxy, o cookie de sessão fica no domínio do app.
 * Também aplica proteção contra força bruta antes de repassar tentativas de login.
 */
import type { Context } from 'hono';
import { sql } from 'drizzle-orm';
import type { AppEnv } from '../env';

const ALLOWED = new Set([
  'sign-in/email', 'sign-out', 'get-session', 'token', 'request-password-reset', 'reset-password',
  'change-password', 'update-user', 'list-sessions', 'revoke-sessions', 'revoke-other-sessions',
]);
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

export async function authProxy(c: Context<AppEnv>) {
  const path = c.req.path.replace(/^\/api\/auth\/?/, '');
  if (!ALLOWED.has(path) && !path.startsWith('reset-password/')) return c.json({ error: 'Operação não permitida' }, 404);
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  const db = c.get('db');
  const isLogin = path === 'sign-in/email' && c.req.method === 'POST';
  const bodyText = c.req.method === 'GET' || c.req.method === 'HEAD' ? undefined : await c.req.text();
  let emailKey = '';

  if (isLogin || path === 'request-password-reset') {
    if (c.env.AUTH_LIMITER) {
      const { success } = await c.env.AUTH_LIMITER.limit({ key: `auth:${ip}` });
      if (!success) return c.json({ error: 'Muitas tentativas. Aguarde um minuto.' }, 429);
    }
  }
  if (isLogin) {
    try { emailKey = `email:${String(JSON.parse(bodyText ?? '{}').email ?? '').toLowerCase().trim()}`; } catch { return c.json({ error: 'Requisição inválida' }, 400); }
    const locked = await db.execute(sql`select key from login_attempts where key in (${`ip:${ip}`}, ${emailKey}) and locked_until > now() limit 1`);
    if (locked.rows.length) return c.json({ error: `Acesso temporariamente bloqueado por excesso de tentativas. Tente em ${LOCK_MINUTES} minutos.` }, 429);
  }

  const target = new URL(`${c.env.NEON_AUTH_URL}/${path}`);
  target.search = new URL(c.req.url).search;
  const headers = new Headers();
  for (const h of ['content-type', 'cookie', 'user-agent', 'accept']) { const v = c.req.header(h); if (v) headers.set(h, v); }
  headers.set('origin', new URL(c.req.url).origin);
  headers.set('x-forwarded-for', ip);
  const upstream = await fetch(target, { method: c.req.method, headers, body: bodyText, redirect: 'manual' });

  if (isLogin) {
    const ok = upstream.status === 200;
    const keys = [`ip:${ip}`, emailKey];
    c.executionCtx.waitUntil((async () => {
      if (ok) {
        await db.execute(sql`delete from login_attempts where key in (${keys[0]}, ${keys[1]})`);
        await db.execute(sql`insert into audit_logs (action, entity, ip, data) values ('login_success', 'auth', ${ip}, ${JSON.stringify({ email: emailKey.slice(6) })}::jsonb)`);
      } else {
        for (const k of keys) {
          await db.execute(sql`insert into login_attempts (key, failures, updated_at) values (${k}, 1, now())
            on conflict (key) do update set failures = case when login_attempts.updated_at < now() - interval '1 hour' then 1 else login_attempts.failures + 1 end,
              locked_until = case when login_attempts.failures + 1 >= ${MAX_FAILURES} then now() + make_interval(mins => ${LOCK_MINUTES}) else login_attempts.locked_until end,
              updated_at = now()`);
        }
        await db.execute(sql`insert into audit_logs (action, entity, ip, data) values ('login_failure', 'auth', ${ip}, ${JSON.stringify({ email: emailKey.slice(6) })}::jsonb)`);
      }
    })().catch((e) => console.error('login audit', e)));
  }

  const out = new Headers();
  for (const h of ['content-type', 'set-auth-jwt', 'location', 'cache-control']) { const v = upstream.headers.get(h); if (v) out.set(h, v); }
  for (const cookie of upstream.headers.getSetCookie()) {
    // Remove Domain do provedor para o cookie pertencer ao domínio do app; mantém HttpOnly/Secure/SameSite.
    out.append('set-cookie', cookie.replace(/;\s*Domain=[^;]+/i, '').replace(/;\s*Partitioned/i, ''));
  }
  out.set('cache-control', 'no-store');
  return new Response(upstream.body, { status: upstream.status, headers: out });
}
