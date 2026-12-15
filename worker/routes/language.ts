/** Área de idiomas: teste de nivelamento (algorítmico) e catálogo da conversa por voz (recurso pago por usuário). */
import { Hono } from 'hono';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import type { AppEnv } from '../env';
import { badRequest } from '../lib/errors';
import { gradePlacement, placementBank, blockMaxLevel, levelRank } from '../lib/placement';
import { hasFeature } from '../lib/auth';
import { recordActivity } from '../lib/gamification';
import { VOICE_SCENARIOS } from '../lib/voice';

export const language = new Hono<AppEnv>();

const shuffle = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

language.get('/placement', async (c) => {
  const contest = c.get('contest');
  const bank = placementBank(contest.slug);
  const last = (await c.get('db').execute(sql`select level, correct, total, created_at from placement_results where user_id = ${c.get('user').id} and contest_id = ${contest.id} order by id desc limit 1`)).rows[0] ?? null;
  if (!bank) return c.json({ available: false, items: [], last });
  return c.json({ available: true, last, items: bank.map((q) => ({ id: q.id, level: q.level, prompt: q.prompt, options: shuffle(q.options) })) });
});

language.post('/placement', async (c) => {
  const { answers } = z.object({ answers: z.record(z.string().max(40), z.string().max(200)) }).parse(await c.req.json());
  const contest = c.get('contest'); const db = c.get('db'); const u = c.get('user');
  const r = gradePlacement(contest.slug, answers);
  if (!r) throw badRequest('Esta área não tem teste de nivelamento.');
  if (Object.keys(answers).length < Math.ceil(r.total / 2)) throw badRequest('Responda pelo menos metade das questões.');
  await db.execute(sql`insert into placement_results (user_id, contest_id, level, correct, total, detail) values (${u.id}, ${contest.id}, ${r.level}, ${r.correct}, ${r.total}, ${JSON.stringify({ byLevel: r.byLevel, review: r.review })}::jsonb)`);
  // Unidade recomendada para começar: a primeira cujo nível máximo está no nível do aluno ou acima
  const units = (await db.execute(sql`select slug, name, block from subjects where contest_id = ${contest.id} order by sort`)).rows as Array<{ slug: string; name: string; block: string | null }>;
  const start = units.find((s) => levelRank(blockMaxLevel(s.block)) >= Math.max(0, levelRank(r.level))) ?? units[0] ?? null;
  const act = await recordActivity(db, u.id, { xp: 20, reason: `Teste de nivelamento (${contest.short_name})`, refType: 'placement', refId: contest.slug });
  return c.json({ ...r, start, activity: act }, 201);
});

/** Cenários da conversa por voz + se o recurso está liberado para a conta (e como liberar). */
language.get('/voice/scenarios', async (c) => {
  const contest = c.get('contest');
  const unlocked = hasFeature(c.get('access'), 'voice');
  const billing = (await c.get('db').execute(sql`select value from system_settings where key = 'billing.voice'`)).rows[0] as { value: { price?: number; paymentUrl?: string | null; note?: string } } | undefined;
  return c.json({ unlocked, price: billing?.value.price ?? 19.9, paymentUrl: billing?.value.paymentUrl ?? null, note: billing?.value.note ?? null, scenarios: VOICE_SCENARIOS[contest.slug] ?? [] });
});
