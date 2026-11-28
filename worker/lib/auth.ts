import { createRemoteJWKSet, jwtVerify } from 'jose';
import { createMiddleware } from 'hono/factory';
import { sql } from 'drizzle-orm';
import type { AppEnv, AuthUser, Env } from '../env';
import { HttpError } from './errors';
import { users } from '../../database/schema';

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
let jwksUrl = '';
const knownUsers = new Map<string, AuthUser>(); // cache por isolate (evita upsert a cada request)

function getJwks(env: Env) {
  const url = `${env.NEON_AUTH_URL}/.well-known/jwks.json`;
  if (!jwks || jwksUrl !== url) { jwks = createRemoteJWKSet(new URL(url), { cacheMaxAge: 10 * 60_000, cooldownDuration: 30_000 }); jwksUrl = url; }
  return jwks;
}

/** Valida o JWT EdDSA emitido pelo Neon Managed Better Auth (iss = aud = origem da URL de auth). */
export async function verifyToken(env: Env, token: string) {
  const origin = new URL(env.NEON_AUTH_URL).origin;
  const { payload } = await jwtVerify(token, getJwks(env), { algorithms: ['EdDSA'], issuer: origin, audience: origin });
  if (!payload.sub || typeof payload.email !== 'string') throw new HttpError(401, 'Token inválido', 'unauthorized');
  if (payload.banned === true) throw new HttpError(403, 'Usuário bloqueado', 'forbidden');
  return { id: payload.sub, email: payload.email.toLowerCase(), name: (payload.name as string) ?? null };
}

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'Sessão expirada. Faça login novamente.', 'unauthorized');
  let claims;
  try { claims = await verifyToken(c.env, token); } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(401, 'Sessão expirada. Faça login novamente.', 'unauthorized');
  }
  // Plataforma privada: se houver lista de e-mails autorizados, qualquer outra conta é recusada
  // (defesa extra caso um provedor social do Neon Auth crie contas fora do fluxo do app).
  const allowed = (c.env.ALLOWED_EMAILS ?? c.env.ADMIN_EMAILS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (allowed.length && !allowed.includes(claims.email)) throw new HttpError(403, 'Acesso restrito ao titular da plataforma.', 'forbidden');
  let user = knownUsers.get(claims.id);
  if (!user) {
    const db = c.get('db');
    const admins = (c.env.ADMIN_EMAILS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    // Cadastro público está desativado no Neon Auth; o primeiro usuário (ou ADMIN_EMAILS) recebe papel admin.
    const rows = await db.execute(sql`
      insert into users (id, email, name, role, last_seen_at)
      values (${claims.id}, ${claims.email}, ${claims.name},
        case when ${admins.includes(claims.email)} or not exists (select 1 from users) then 'admin' else 'student' end, now())
      on conflict (id) do update set email = excluded.email, name = coalesce(excluded.name, users.name), last_seen_at = now(),
        role = case when ${admins.includes(claims.email)} then 'admin' else users.role end
      returning id, email, name, role`);
    const r = rows.rows[0] as { id: string; email: string; name: string | null; role: 'student' | 'admin' };
    user = { id: r.id, email: r.email, name: r.name, role: r.role };
    knownUsers.set(user.id, user);
    void users;
  }
  c.set('user', user);
  await next();
});

export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get('user')?.role !== 'admin') throw new HttpError(403, 'Apenas administradores.', 'forbidden');
  await next();
});
