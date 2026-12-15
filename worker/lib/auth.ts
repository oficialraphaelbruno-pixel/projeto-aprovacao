import { createRemoteJWKSet, jwtVerify } from 'jose';
import { createMiddleware } from 'hono/factory';
import { sql } from 'drizzle-orm';
import type { Access, AppEnv, AuthUser, Env } from '../env';
import type { Db } from './db';
import { HttpError } from './errors';
import { users } from '../../database/schema';

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
let jwksUrl = '';
const knownUsers = new Map<string, AuthUser>(); // cache por isolate (evita upsert a cada request)

/* ───────── Acesso de convidados (tabela user_access), com cache curto por isolate ───────── */
type AccessRow = { status: string; contests: string[] | null; ai_monthly_limit_brl: string | null; features: string[] | null };
const accessCache = new Map<string, { at: number; row: AccessRow | null }>();
export const invalidateAccess = (email?: string) => { if (email) accessCache.delete(email.toLowerCase()); else accessCache.clear(); };
async function loadAccess(db: Db, email: string): Promise<AccessRow | null> {
  const hit = accessCache.get(email);
  if (hit && Date.now() - hit.at < 60_000) return hit.row;
  const r = await db.execute(sql`select status, contests, ai_monthly_limit_brl, features from user_access where email = ${email}`);
  const row = (r.rows[0] as AccessRow | undefined) ?? null;
  accessCache.set(email, { at: Date.now(), row });
  return row;
}
const list = (v?: string) => (v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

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
  // Plataforma privada: o titular (ADMIN_EMAILS) tem acesso total; convidados precisam estar ativos em user_access.
  const db0 = c.get('db');
  // Sem ADMIN_EMAILS configurado (desenvolvimento local), qualquer conta autenticada é tratada como titular.
  const owners = list(c.env.ADMIN_EMAILS);
  const isOwner = owners.length === 0 || owners.includes(claims.email);
  let access: Access = { contests: null, aiLimitBrl: null, features: 'all' };
  if (!isOwner) {
    const row = await loadAccess(db0, claims.email);
    if (row) {
      if (row.status !== 'active') throw new HttpError(403, 'Seu acesso está suspenso. Fale com o administrador.', 'forbidden');
      access = { contests: row.contests?.length ? row.contests : null, aiLimitBrl: row.ai_monthly_limit_brl == null ? null : Number(row.ai_monthly_limit_brl), features: row.features ?? [] };
    } else if (!list(c.env.ALLOWED_EMAILS).includes(claims.email)) {
      throw new HttpError(403, 'Acesso restrito. Peça um convite ao administrador da plataforma.', 'forbidden');
    }
  }
  c.set('access', access);
  let user = knownUsers.get(claims.id);
  if (!user) {
    const db = c.get('db');
    const admins = list(c.env.ADMIN_EMAILS);
    // Cadastro público está desativado no Neon Auth; o primeiro usuário (ou ADMIN_EMAILS) recebe papel admin.
    const rows = await db.execute(sql`
      insert into users (id, email, name, role, last_seen_at)
      values (${claims.id}, ${claims.email}, ${claims.name},
        case when ${admins.includes(claims.email)} or (${admins.length === 0} and not exists (select 1 from users)) then 'admin' else 'student' end, now())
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

/** Recursos extras (pagos ou em teste) liberados por usuário. O titular tem todos. */
export const hasFeature = (access: Access | undefined, feature: string) => !access || access.features === 'all' || access.features.includes(feature);
