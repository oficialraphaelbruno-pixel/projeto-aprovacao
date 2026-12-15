import type { Db } from './lib/db';
import type { Contest } from './lib/contest';

export interface Env {
  ASSETS: Fetcher;
  DATABASE_URL: string;
  OPENAI_API_KEY?: string;
  NEON_AUTH_URL: string; // https://<ep>.neonauth.<region>.aws.neon.tech/<db>/auth
  ADMIN_EMAILS?: string; // e-mails com papel admin, separados por vírgula
  ALLOWED_EMAILS?: string; // e-mails autorizados a usar a API (padrão: ADMIN_EMAILS)
  APP_ORIGIN?: string;
  API_LIMITER?: RateLimit;
  AUTH_LIMITER?: RateLimit;
  AI_LIMITER?: RateLimit;
}

export interface RateLimit { limit(opts: { key: string }): Promise<{ success: boolean }> }

export interface AuthUser { id: string; email: string; name: string | null; role: 'student' | 'admin' }

/** Acesso do usuário: áreas liberadas (null = todas) e teto mensal de IA em R$ (null = sem teto). */
export interface Access { contests: string[] | null; aiLimitBrl: number | null; features: string[] | 'all' }

export type AppEnv = { Bindings: Env; Variables: { user: AuthUser; db: Db; requestId: string; contest: Contest; access: Access } };
