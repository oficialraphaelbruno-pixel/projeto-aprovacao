/**
 * Concurso ativo da requisição. O cliente envia `x-contest: <slug>`; o servidor valida contra a tabela `contests`
 * (cache por isolate) e expõe c.get('contest'). Todas as consultas de conteúdo filtram por contest.id — as áreas não se misturam.
 */
import { createMiddleware } from 'hono/factory';
import { sql } from 'drizzle-orm';
import type { AppEnv } from '../env';
import type { Db } from './db';

export interface Contest {
  id: number; slug: string; name: string; short_name: string; kind: string; organization: string; position: string; board: string | null;
  exam_date: string | null; theme: Record<string, unknown>; logo: string | null; icon: string | null; info: Record<string, unknown> | null; sort: number;
}
export const DEFAULT_CONTEST = 'banco-do-brasil';

let cache: { at: number; list: Contest[] } | null = null;
export async function listContests(db: Db, fresh = false): Promise<Contest[]> {
  if (!fresh && cache && Date.now() - cache.at < 120_000) return cache.list;
  const r = await db.execute(sql`select id, slug, name, short_name, kind, organization, position, board, exam_date::text exam_date, theme, logo, icon, info, sort from contests where active order by sort, id`);
  cache = { at: Date.now(), list: r.rows as unknown as Contest[] };
  return cache.list;
}

export const withContest = createMiddleware<AppEnv>(async (c, next) => {
  const list = await listContests(c.get('db'));
  const slug = (c.req.header('x-contest') ?? c.req.query('concurso') ?? DEFAULT_CONTEST).trim();
  const contest = list.find((x) => x.slug === slug) ?? list.find((x) => x.slug === DEFAULT_CONTEST) ?? list[0];
  c.set('contest', contest);
  await next();
});
