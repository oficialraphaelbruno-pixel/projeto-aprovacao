/** Planejamento, sessões/Pomodoro, analytics, gamificação, jogos, anotações, redações e biblioteca. */
import { Hono } from 'hono';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import type { AppEnv } from '../env';
import * as svc from '../lib/services';
import { recordActivity, XP_RULES, xpForLevel, gameXp } from '../lib/gamification';
import { notFound, badRequest } from '../lib/errors';
import { searchMaterials } from '../lib/rag';

export const activity = new Hono<AppEnv>();
const id = (v: string) => { const n = Number(v); if (!Number.isInteger(n) || n <= 0) throw badRequest('id inválido'); return n; };

/* ───────── Planejamento ───────── */
activity.get('/plans/active', async (c) => {
  const u = c.get('user');
  const r = await c.get('db').execute(sql`select p.*, (select coalesce(json_agg(json_build_object('id', sc.id, 'subjectId', sc.subject_id, 'subject', s.name, 'color', s.color, 'slug', s.slug, 'minutes', sc.minutes, 'position', sc.position,
      'doneThisWeek', coalesce((select sum(ss.actual_minutes) from study_sessions ss where ss.user_id = ${u.id} and ss.subject_id = sc.subject_id and ss.started_at >= date_trunc('week', now())), 0)) order by sc.position), '[]'::json)
    from study_cycles sc join subjects s on s.id = sc.subject_id where sc.plan_id = p.id) cycle
    from study_plans p where p.user_id = ${u.id} and p.active and p.contest_id = ${c.get('contest').id} order by p.id desc limit 1`);
  return c.json(r.rows[0] ?? null);
});
activity.post('/plans', async (c) => {
  const b = z.object({ weeklyHours: z.number().min(1).max(80), examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(), title: z.string().max(120).optional() }).parse(await c.req.json());
  return c.json(await svc.createStudyPlan(c.get('db'), c.get('user').id, { ...b, contestId: c.get('contest').id }), 201);
});
activity.post('/study-sessions/guided', async (c) => {
  const { minutes } = z.object({ minutes: z.number().int().min(10).max(300) }).parse(await c.req.json());
  return c.json(await svc.buildStudySession(c.get('db'), c.get('user').id, c.get('contest').id, minutes), 201);
});
activity.get('/study-sessions', async (c) => c.json((await c.get('db').execute(sql`select ss.*, s.name subject from study_sessions ss left join subjects s on s.id = ss.subject_id where ss.user_id = ${c.get('user').id} and ss.contest_id = ${c.get('contest').id} order by ss.started_at desc limit 50`)).rows));
activity.post('/study-sessions', async (c) => {
  const b = z.object({ kind: z.enum(['pomodoro', 'reading', 'questions', 'review']), subjectSlug: z.string().nullable().optional(), topicId: z.number().int().nullable().optional(), plannedMinutes: z.number().int().min(1).max(300) }).parse(await c.req.json());
  const r = await c.get('db').execute(sql`insert into study_sessions (user_id, contest_id, kind, subject_id, topic_id, planned_minutes) values (${c.get('user').id}, ${c.get('contest').id}, ${b.kind}, (select id from subjects where slug = ${b.subjectSlug ?? null} and contest_id = ${c.get('contest').id}), ${b.topicId ?? null}, ${b.plannedMinutes}) returning *`);
  return c.json(r.rows[0], 201);
});
/** Encerra a sessão: minutos efetivos validados no servidor (não podem exceder o tempo decorrido). */
activity.post('/study-sessions/:id/finish', async (c) => {
  const b = z.object({ actualMinutes: z.number().int().min(0).max(300), notes: z.string().max(2000).optional() }).parse(await c.req.json());
  const db = c.get('db'); const u = c.get('user'); const sid = id(c.req.param('id'));
  const r = await db.execute(sql`update study_sessions set ended_at = now(), notes = ${b.notes ?? null},
      actual_minutes = least(${b.actualMinutes}, ceil(extract(epoch from now() - started_at) / 60)::int + 1)
    where id = ${sid} and user_id = ${u.id} and ended_at is null returning actual_minutes, subject_id`);
  const row = r.rows[0] as { actual_minutes: number; subject_id: number | null } | undefined;
  if (!row) throw badRequest('Sessão inexistente ou já encerrada');
  await db.execute(sql`update study_cycles sc set completed_minutes = completed_minutes + ${row.actual_minutes} from study_plans p where p.id = sc.plan_id and p.user_id = ${u.id} and p.active and sc.subject_id = ${row.subject_id}`);
  const act = row.actual_minutes > 0 ? await recordActivity(db, u.id, { xp: row.actual_minutes * XP_RULES.focusMinute, reason: 'Tempo de estudo', refType: 'study_session', refId: sid, metric: 'minutes', amount: row.actual_minutes }) : null;
  return c.json({ actualMinutes: row.actual_minutes, activity: act });
});
activity.get('/study-goals', async (c) => c.json((await c.get('db').execute(sql`select * from study_goals where user_id = ${c.get('user').id}`)).rows));
activity.put('/study-goals', async (c) => {
  const b = z.object({ period: z.enum(['daily', 'weekly']), metric: z.enum(['minutes', 'questions', 'flashcards', 'simulations']), target: z.number().int().min(1).max(10000) }).parse(await c.req.json());
  await c.get('db').execute(sql`insert into study_goals (user_id, period, metric, target) values (${c.get('user').id}, ${b.period}, ${b.metric}, ${b.target}) on conflict (user_id, period, metric) do update set target = excluded.target`);
  return c.json({ ok: true });
});

/* ───────── Analytics ───────── */
activity.get('/analytics', async (c) => {
  const db = c.get('db'); const u = c.get('user'); const days = Math.min(180, Math.max(7, Number(c.req.query('dias') ?? 30))); const cid = c.get('contest').id;
  const qIn = sql`question_id in (select q.id from questions q join subjects s on s.id = q.subject_id where s.contest_id = ${cid})`;
  const [perf, stats, readiness, weak, extra] = await Promise.all([
    svc.getPerformance(db, u.id, cid), svc.getStudyStatistics(db, u.id, days), svc.readinessIndex(db, u.id, cid), svc.getWeakTopics(db, u.id, cid, 10),
    db.execute(sql`select
      (select coalesce(json_agg(x order by x.day), '[]'::json) from (select day::text, reviews, again, hard, good, easy from memory_performance where user_id = ${u.id} and day > current_date - ${days}::int) x) memory,
      (select coalesce(json_agg(x order by x.finished_at), '[]'::json) from (select ss.finished_at, sr.score, sim.title from simulation_sessions ss join simulation_results sr on sr.session_id = ss.id join simulations sim on sim.id = ss.simulation_id where ss.user_id = ${u.id} and sim.contest_id = ${cid}) x) simulation_trend,
      (select coalesce(json_agg(x), '[]'::json) from (select extract(hour from created_at at time zone 'America/Sao_Paulo')::int as hour, count(*) n, round(avg(case when is_correct then 1 else 0 end), 3) acc from question_attempts where user_id = ${u.id} and ${qIn} group by 1 order by 1) x) by_hour,
      (select round(avg(time_ms) / 1000.0, 1) from question_attempts where user_id = ${u.id} and ${qIn} and time_ms is not null) avg_seconds_per_question,
      (select coalesce(json_agg(x), '[]'::json) from (select origin, count(*) n, round(avg(case when a.is_correct then 1 else 0 end), 3) acc from question_attempts a join questions q on q.id = a.question_id join subjects s on s.id = q.subject_id where a.user_id = ${u.id} and s.contest_id = ${cid} group by origin) x) by_origin`)]);
  return c.json({ performance: perf, statistics: stats, readiness, weak, ...(extra.rows[0] as object) });
});

/* ───────── Gamificação ───────── */
activity.get('/gamification', async (c) => {
  const u = c.get('user');
  const r = await c.get('db').execute(sql`select
    (select row_to_json(l) from (select * from user_levels where user_id = ${u.id}) l) level,
    (select coalesce(json_agg(x order by x.unlocked_at nulls last, x.xp), '[]'::json) from (select a.slug, a.name, a.description, a.icon, a.xp, ua.unlocked_at from achievements a left join user_achievements ua on ua.achievement_id = a.id and ua.user_id = ${u.id}) x) achievements,
    (select coalesce(json_agg(x), '[]'::json) from (select amount, reason, created_at from xp_transactions where user_id = ${u.id} order by id desc limit 30) x) history,
    (select coalesce(json_agg(x), '[]'::json) from (select game_slug, max(score) best_score, max(max_streak) best_streak, count(*) plays from game_sessions where user_id = ${u.id} and finished_at is not null group by game_slug) x) records`);
  const row = r.rows[0] as { level: { level: number } | null };
  const lvl = row.level?.level ?? 1;
  return c.json({ ...row, nextLevelXp: xpForLevel(lvl + 1), currentLevelXp: xpForLevel(lvl) });
});

/* ───────── Jogos (conteúdo do banco; lógica no navegador; resultado validado e salvo aqui) ───────── */
/** Jogos do concurso ativo: só aparecem os que têm conteúdo desse concurso (recordes também são por concurso). */
activity.get('/games', async (c) => {
  const cid = c.get('contest').id;
  const idioma = c.get('contest').kind === 'idioma';
  const r = await c.get('db').execute(sql`select g.*, (case g.slug
      when 'memoria-bancaria' then (select count(*) from financial_glossary x where x.contest_id = ${cid} and (x.acronym is not null or ${idioma}))
      when 'conecte-os-conceitos' then (select count(*) from financial_glossary x where x.contest_id = ${cid})
      when 'desafio-do-mercado' then ${idioma ? 0 : 1}
      when 'numeros-em-ingles' then ${c.get('contest').slug === 'ingles' ? 1 : 0}
      when 'numeros-em-coreano' then ${c.get('contest').slug === 'coreano' ? 1 : 0}
      when 'fale-a-frase' then (select count(*) from game_questions q where q.game_slug = 'frase-en' and q.contest_id = ${cid})
      when 'monte-a-frase' then (select count(*) from game_questions q where q.game_slug = 'frase-en' and q.contest_id = ${cid})
      when 'ouca-e-escreva' then (select count(*) from game_questions q where q.game_slug = 'frase-en' and q.contest_id = ${cid})
      when 'quiz-relampago' then (select count(*) from game_questions q where q.contest_id = ${cid})
      when 'escada-da-aprovacao' then (select count(*) from game_questions q where q.contest_id = ${cid})
      else (select count(*) from game_questions q where q.game_slug = g.slug and q.contest_id = ${cid}) end) items,
    (select max(score) from game_sessions s where s.game_slug = g.slug and s.user_id = ${c.get('user').id} and s.contest_id = ${cid}) best from games g order by sort`);
  return c.json((r.rows as Array<{ slug: string; items: number }>).filter((g) => Number(g.items) > (g.slug === 'memoria-bancaria' ? 3 : 0)));
});
activity.get('/games/:slug/content', async (c) => {
  const db = c.get('db'); const slug = c.req.param('slug'); const n = Math.min(60, Number(c.req.query('n') ?? 12)); const cid = c.get('contest').id;
  if (slug === 'memoria-bancaria' || slug === 'conecte-os-conceitos') {
    const needAcronym = slug === 'memoria-bancaria' && c.get('contest').kind !== 'idioma';
    const r = await db.execute(sql`select id, term, acronym, left(definition, 160) definition from financial_glossary where contest_id = ${cid} and ${needAcronym ? sql`acronym is not null` : sql`true`} order by random() limit ${n}`);
    return c.json({ kind: 'pairs', items: r.rows });
  }
  if (slug === 'quiz-relampago' || slug === 'escada-da-aprovacao') {
    const u = c.get('user');
    // Mistura itens de jogo e questões reais do banco (priorizando as que o aluno erra)
    const gq = await db.execute(sql`select id, prompt, answer, options, explanation, difficulty, 'game' src from game_questions where contest_id = ${cid} and game_slug in ('desafio-das-siglas', 'quem-faz-o-que', 'complete-o-conceito', 'verdadeiro-ou-falso', 'simulador-de-agencia') order by ${slug === 'escada-da-aprovacao' ? sql`difficulty, random()` : sql`random()`} limit ${n}`);
    const qq = await db.execute(sql`select q.id, left(q.statement, 600) prompt, k.correct_label answer, (select json_agg(o.label || ') ' || o.text order by o.label) from question_options o where o.question_id = q.id) options, null explanation, q.difficulty, 'question' src
      from questions q join answer_keys k on k.question_id = q.id where q.status = 'active' and k.correct_label is not null and q.subject_id in (select id from subjects where contest_id = ${cid})
      order by (exists (select 1 from error_notebook e where e.user_id = ${u.id} and e.question_id = q.id and e.resolved_at is null)) desc, random() limit ${Math.ceil(n / 3)}`);
    const items = [...gq.rows, ...qq.rows.map((q) => { const r = q as { options: string[]; answer: string }; return { ...r, answer: r.options.find((o) => o.startsWith(r.answer + ')')) ?? r.answer }; })];
    return c.json({ kind: 'quiz', items: slug === 'escada-da-aprovacao' ? items.sort((a, b) => Number((a as { difficulty: number }).difficulty) - Number((b as { difficulty: number }).difficulty)) : items.sort(() => Math.random() - 0.5) });
  }
  if (slug === 'desafio-do-mercado' || slug === 'numeros-em-ingles' || slug === 'numeros-em-coreano') return c.json({ kind: 'calc', items: [] }); // gerado proceduralmente no navegador
  if (slug === 'fale-a-frase' || slug === 'monte-a-frase' || slug === 'ouca-e-escreva') {
    const r = await db.execute(sql`select id, prompt, answer, options, explanation, difficulty from game_questions where game_slug = 'frase-en' and contest_id = ${cid} order by random() limit ${Math.min(n, 10)}`);
    if (!r.rows.length) throw notFound('Jogo sem conteúdo');
    return c.json({ kind: 'phrases', items: r.rows });
  }
  const r = await db.execute(sql`select id, prompt, answer, options, explanation, difficulty from game_questions where game_slug = ${slug} and contest_id = ${cid} order by random() limit ${n}`);
  if (!r.rows.length) throw notFound('Jogo sem conteúdo');
  return c.json({ kind: 'quiz', items: r.rows });
});
activity.post('/games/:slug/sessions', async (c) => {
  const b = z.object({
    score: z.number().int().min(0).max(100000), correct: z.number().int().min(0).max(500), wrong: z.number().int().min(0).max(500), maxStreak: z.number().int().min(0).max(500), durationSeconds: z.number().int().min(1).max(7200),
    results: z.array(z.object({ gameQuestionId: z.number().int().nullable().optional(), refType: z.enum(['glossary', 'formula', 'question', 'game']).optional(), refId: z.number().int().optional(), correct: z.boolean(), timeMs: z.number().int().min(0).max(600000).optional() })).max(500),
  }).parse(await c.req.json());
  const db = c.get('db'); const u = c.get('user'); const slug = c.req.param('slug');
  const exists = await db.execute(sql`select 1 from games where slug = ${slug}`);
  if (!exists.rows.length) throw notFound('Jogo não encontrado');
  // Validação anti-trapaça básica: acertos coerentes com os resultados enviados e com a duração
  const correct = b.results.length ? b.results.filter((r) => r.correct).length : b.correct;
  const wrong = b.results.length ? b.results.length - correct : b.wrong;
  if (correct > b.durationSeconds * 2) throw badRequest('Resultado inconsistente');
  const s = await db.execute(sql`insert into game_sessions (user_id, contest_id, game_slug, score, correct, wrong, max_streak, duration_seconds, started_at, finished_at)
    values (${u.id}, ${c.get('contest').id}, ${slug}, ${Math.min(b.score, (correct + 1) * 500)}, ${correct}, ${wrong}, ${Math.min(b.maxStreak, correct)}, ${b.durationSeconds}, now() - make_interval(secs => ${b.durationSeconds}), now()) returning id`);
  const sid = Number((s.rows[0] as { id: number }).id);
  if (b.results.length) {
    await db.execute(sql`insert into game_results (session_id, game_question_id, ref_type, ref_id, correct, time_ms) values ${sql.join(b.results.map((r) => sql`(${sid}, (select id from game_questions where id = ${r.refType === 'game' || !r.refType ? r.gameQuestionId ?? r.refId ?? null : null}::int), ${r.refType ?? 'game'}, ${r.refId ?? null}, ${r.correct}, ${r.timeMs ?? null})`), sql`, `)}`);
    // Erros em jogos alimentam a revisão espaçada (termos do glossário e questões)
    for (const r of b.results.filter((x) => !x.correct && x.refId && (x.refType === 'glossary' || x.refType === 'question' || x.refType === 'formula'))) {
      await svc.scheduleReview(db, u.id, r.refType as 'glossary' | 'question' | 'formula', r.refId!);
    }
  }
  // XP proporcional ao desempenho: base + acertos + bônus de sequência, com teto por partida (anti-farm)
  const xpGained = gameXp(correct, Math.min(b.maxStreak, correct));
  const act = await recordActivity(db, u.id, { xp: xpGained, reason: `Arena: ${slug}`, refType: 'game', refId: sid, metric: 'games', correct, also: { questions: correct + wrong, minutes: Math.round(b.durationSeconds / 60) } });
  const best = await db.execute(sql`select max(score) best from game_sessions where user_id = ${u.id} and game_slug = ${slug} and contest_id = ${c.get('contest').id}`);
  return c.json({ sessionId: sid, best: Number((best.rows[0] as { best: number }).best), xpGained, activity: act });
});

/* ───────── Anotações, resumos, mapas mentais ───────── */
activity.get('/notes', async (c) => c.json((await c.get('db').execute(sql`select n.*, s.name subject from personal_notes n left join subjects s on s.id = n.subject_id where n.user_id = ${c.get('user').id} and n.contest_id = ${c.get('contest').id} order by n.updated_at desc`)).rows));
activity.post('/notes', async (c) => {
  const b = z.object({ title: z.string().min(1).max(200), body: z.string().max(50000), subjectSlug: z.string().nullable().optional() }).parse(await c.req.json());
  const r = await c.get('db').execute(sql`insert into personal_notes (user_id, contest_id, title, body, subject_id) values (${c.get('user').id}, ${c.get('contest').id}, ${b.title}, ${b.body}, (select id from subjects where slug = ${b.subjectSlug ?? null} and contest_id = ${c.get('contest').id})) returning *`);
  return c.json(r.rows[0], 201);
});
activity.put('/notes/:id', async (c) => {
  const b = z.object({ title: z.string().min(1).max(200), body: z.string().max(50000) }).parse(await c.req.json());
  await c.get('db').execute(sql`update personal_notes set title = ${b.title}, body = ${b.body}, updated_at = now() where id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id}`);
  return c.json({ ok: true });
});
activity.delete('/notes/:id', async (c) => { await c.get('db').execute(sql`delete from personal_notes where id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id}`); return c.json({ ok: true }); });
activity.get('/summaries', async (c) => c.json((await c.get('db').execute(sql`select ss.*, s.name subject from study_summaries ss left join subjects s on s.id = ss.subject_id where ss.user_id = ${c.get('user').id} and ss.contest_id = ${c.get('contest').id} order by ss.created_at desc`)).rows));
activity.delete('/summaries/:id', async (c) => { await c.get('db').execute(sql`delete from study_summaries where id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id}`); return c.json({ ok: true }); });
activity.get('/mindmaps', async (c) => c.json((await c.get('db').execute(sql`select m.*, s.name subject from mind_maps m left join subjects s on s.id = m.subject_id where m.user_id = ${c.get('user').id} and m.contest_id = ${c.get('contest').id} order by m.created_at desc`)).rows));
const mindNode: z.ZodType<{ label: string; children: unknown[] }> = z.lazy(() => z.object({ label: z.string().min(1).max(200), children: z.array(mindNode).max(30) }));
activity.post('/mindmaps', async (c) => {
  const b = z.object({ title: z.string().min(1).max(200), data: mindNode, subjectSlug: z.string().nullable().optional() }).parse(await c.req.json());
  const r = await c.get('db').execute(sql`insert into mind_maps (user_id, contest_id, title, data, subject_id, origin) values (${c.get('user').id}, ${c.get('contest').id}, ${b.title}, ${JSON.stringify(b.data)}::jsonb, (select id from subjects where slug = ${b.subjectSlug ?? null} and contest_id = ${c.get('contest').id}), 'manual') returning *`);
  return c.json(r.rows[0], 201);
});
activity.delete('/mindmaps/:id', async (c) => { await c.get('db').execute(sql`delete from mind_maps where id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id}`); return c.json({ ok: true }); });

/* ───────── Redações ───────── */
activity.get('/essays', async (c) => c.json((await c.get('db').execute(sql`select e.*, (select row_to_json(r) from (select score, criteria, feedback, created_at from essay_reviews er where er.essay_id = e.id order by id desc limit 1) r) review
  from essays e where e.user_id = ${c.get('user').id} and e.contest_id = ${c.get('contest').id} order by e.created_at desc`)).rows));
activity.post('/essays', async (c) => {
  const b = z.object({ theme: z.string().min(3).max(500), body: z.string().min(50).max(15000) }).parse(await c.req.json());
  const words = b.body.trim().split(/\s+/).length;
  const r = await c.get('db').execute(sql`insert into essays (user_id, contest_id, theme, body, word_count) values (${c.get('user').id}, ${c.get('contest').id}, ${b.theme}, ${b.body}, ${words}) returning *`);
  await recordActivity(c.get('db'), c.get('user').id, { xp: XP_RULES.essay, reason: 'Redação escrita', refType: 'essay', refId: Number((r.rows[0] as { id: number }).id) });
  return c.json(r.rows[0], 201);
});

/* ───────── Biblioteca ───────── */
activity.get('/library', async (c) => c.json((await c.get('db').execute(sql`select m.id, m.title, m.file_name, m.pages, m.author, m.published_year, m.relevance, m.status, m.classification, m.created_at, m.storage_key is not null has_file,
  s.name subject, s.slug subject_slug, s.color, (select count(*) from document_chunks dc where dc.material_id = m.id) chunks,
  (select count(*) from document_embeddings de join document_chunks dc on dc.id = de.chunk_id where dc.material_id = m.id) embeddings
  from study_materials m left join subjects s on s.id = m.subject_id where m.contest_id = ${c.get('contest').id} order by s.sort nulls last, m.title`)).rows));
activity.get('/library/search', async (c) => {
  const q = c.req.query('q')?.trim();
  if (!q || q.length < 2) throw badRequest('Digite ao menos 2 caracteres');
  // Busca textual pura aqui (sem custo de IA); o Mentor usa a busca híbrida.
  return c.json(await searchMaterials(c.get('db'), q, { contestId: c.get('contest').id, subjectSlug: c.req.query('disciplina') || undefined, limit: 12 }));
});
activity.get('/library/:id/pages', async (c) => {
  const page = Math.max(1, Number(c.req.query('pagina') ?? 1));
  const db = c.get('db'); const mid = id(c.req.param('id'));
  const m = await db.execute(sql`select id, title, pages, file_name, storage_key is not null has_file from study_materials where id = ${mid} and contest_id = ${c.get('contest').id}`);
  if (!m.rows.length) throw notFound();
  const p = await db.execute(sql`select page_number, text from document_pages where material_id = ${mid} and page_number between ${page} and ${page + 4} order by page_number`);
  return c.json({ material: m.rows[0], pages: p.rows });
});
