/** Banco de questões, simulados, caderno de erros, flashcards e revisão espaçada. */
import { Hono } from 'hono';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import type { AppEnv } from '../env';
import * as svc from '../lib/services';
import { review as fsrsReview, preview } from '../lib/fsrs';
import { recordActivity, XP_RULES } from '../lib/gamification';
import { notFound, badRequest } from '../lib/errors';

export const learning = new Hono<AppEnv>();
const id = (v: string) => { const n = Number(v); if (!Number.isInteger(n) || n <= 0) throw badRequest('id inválido'); return n; };

/* ───────── Questões ───────── */
learning.get('/questions', async (c) => {
  const u = c.get('user'); const q = c.req.query();
  const page = Math.max(1, Number(q.page ?? 1)); const size = Math.min(50, Math.max(5, Number(q.size ?? 20)));
  // Isolamento: apenas questões de disciplinas do concurso ativo
  const filters = [sql`q.status <> 'draft'`, sql`s.contest_id = ${c.get('contest').id}`];
  if (q.disciplina) filters.push(sql`s.slug = ${q.disciplina}`);
  if (q.topico) filters.push(sql`q.topic_id = ${Number(q.topico)}`);
  if (q.origem) filters.push(sql`q.origin = ${q.origem}`);
  if (q.prova) filters.push(sql`q.exam_paper_id = ${Number(q.prova)}`);
  if (q.ano) filters.push(sql`p.year = ${Number(q.ano)}`);
  if (q.dificuldade) filters.push(sql`q.difficulty = ${Number(q.dificuldade)}`);
  if (q.status === 'nao-resolvidas') filters.push(sql`not exists (select 1 from question_attempts a where a.user_id = ${u.id} and a.question_id = q.id)`);
  if (q.status === 'erradas') filters.push(sql`exists (select 1 from error_notebook e where e.user_id = ${u.id} and e.question_id = q.id and e.resolved_at is null)`);
  if (q.status === 'favoritas') filters.push(sql`exists (select 1 from question_favorites f where f.user_id = ${u.id} and f.question_id = q.id)`);
  if (q.busca) filters.push(sql`q.statement ilike ${'%' + q.busca + '%'}`);
  const where = sql.join(filters, sql` and `);
  const r = await c.get('db').execute(sql`
    select q.id, q.statement, q.origin, q.difficulty, q.status, q.number_in_paper, s.name subject, s.slug subject_slug, s.color, t.name topic, p.title paper, p.year,
      (select json_agg(json_build_object('label', o.label, 'text', o.text) order by o.label) from question_options o where o.question_id = q.id) options,
      (select row_to_json(a) from (select selected_label, is_correct, created_at from question_attempts a where a.user_id = ${u.id} and a.question_id = q.id order by created_at desc limit 1) a) last_attempt,
      exists (select 1 from question_favorites f where f.user_id = ${u.id} and f.question_id = q.id) favorite,
      count(*) over() total
    from questions q join subjects s on s.id = q.subject_id left join topics t on t.id = q.topic_id left join exam_papers p on p.id = q.exam_paper_id
    where ${where} order by ${q.ordem === 'aleatoria' ? sql`random()` : sql`p.year desc nulls last, q.exam_paper_id, q.number_in_paper, q.id desc`}
    limit ${size} offset ${(page - 1) * size}`);
  const total = Number((r.rows[0] as { total?: number } | undefined)?.total ?? 0);
  return c.json({ items: r.rows.map(({ total: _t, ...rest }) => rest), page, size, total });
});

learning.post('/questions/:id/answer', async (c) => {
  const b = z.object({ label: z.enum(['A', 'B', 'C', 'D', 'E']), timeMs: z.number().int().min(0).max(3_600_000).optional() }).parse(await c.req.json());
  const res = await svc.answerQuestion(c.get('db'), c.get('user').id, id(c.req.param('id')), b.label, 'practice', b.timeMs);
  const exp = await c.get('db').execute(sql`select body, origin, "references" from question_explanations where question_id = ${id(c.req.param('id'))} order by (origin = 'official') desc, id desc limit 1`);
  return c.json({ ...res, explanation: exp.rows[0] ?? null });
});
learning.post('/questions/:id/favorite', async (c) => {
  const db = c.get('db'); const u = c.get('user'); const qid = id(c.req.param('id'));
  const del = await db.execute(sql`delete from question_favorites where user_id = ${u.id} and question_id = ${qid} returning 1`);
  if (!del.rows.length) await db.execute(sql`insert into question_favorites (user_id, question_id) values (${u.id}, ${qid}) on conflict do nothing`);
  return c.json({ favorite: !del.rows.length });
});
learning.get('/questions/:id/comments', async (c) => c.json((await c.get('db').execute(sql`select id, body, created_at from question_comments where question_id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id} order by id`)).rows));
learning.post('/questions/:id/comments', async (c) => {
  const { body } = z.object({ body: z.string().min(1).max(2000) }).parse(await c.req.json());
  const r = await c.get('db').execute(sql`insert into question_comments (user_id, question_id, body) values (${c.get('user').id}, ${id(c.req.param('id'))}, ${body}) returning *`);
  return c.json(r.rows[0], 201);
});

/* ───────── Simulados ───────── */
learning.get('/simulations', async (c) => c.json((await c.get('db').execute(sql`
  select sim.*, (select count(*) from simulation_questions sq where sq.simulation_id = sim.id) question_count,
    (select row_to_json(x) from (select ss.id, ss.status, ss.started_at, ss.finished_at, sr.score, sr.correct from simulation_sessions ss left join simulation_results sr on sr.session_id = ss.id
      where ss.simulation_id = sim.id order by ss.id desc limit 1) x) last_session
  from simulations sim where sim.user_id = ${c.get('user').id} and sim.contest_id = ${c.get('contest').id} order by sim.created_at desc limit 100`)).rows));

learning.post('/simulations', async (c) => {
  const b = z.object({
    source: z.enum(['random', 'errors', 'weak', 'paper', 'adaptive', 'bb_distribution']), count: z.number().int().min(1).max(120),
    durationMinutes: z.number().int().min(5).max(360).optional(), subjectSlugs: z.array(z.string()).max(8).optional(), examPaperId: z.number().int().optional(),
    origins: z.array(z.enum(['official', 'ai', 'manual'])).optional(), title: z.string().max(120).optional(),
  }).parse(await c.req.json());
  return c.json(await svc.createSimulation(c.get('db'), c.get('user').id, { ...b, contestId: c.get('contest').id }), 201);
});

learning.post('/simulations/:id/start', async (c) => {
  const db = c.get('db'); const u = c.get('user'); const simId = id(c.req.param('id'));
  const sim = await db.execute(sql`select id, title, duration_minutes from simulations where id = ${simId} and user_id = ${u.id}`);
  if (!sim.rows.length) throw notFound('Simulado não encontrado');
  const open = await db.execute(sql`select id, started_at from simulation_sessions where simulation_id = ${simId} and user_id = ${u.id} and status = 'in_progress' order by id desc limit 1`);
  const session = open.rows[0] ?? (await db.execute(sql`insert into simulation_sessions (simulation_id, user_id) values (${simId}, ${u.id}) returning id, started_at`)).rows[0];
  const sid = Number((session as { id: number }).id);
  const qs = await db.execute(sql`select q.id, q.statement, s.name subject, sq.position,
      (select json_agg(json_build_object('label', o.label, 'text', o.text) order by o.label) from question_options o where o.question_id = q.id) options,
      (select selected_label from simulation_answers sa where sa.session_id = ${sid} and sa.question_id = q.id) selected
    from simulation_questions sq join questions q on q.id = sq.question_id join subjects s on s.id = q.subject_id where sq.simulation_id = ${simId} order by sq.position`);
  // Gabarito NÃO é enviado durante a prova
  return c.json({ simulation: sim.rows[0], session, questions: qs.rows });
});

learning.put('/simulation-sessions/:sid/answers/:qid', async (c) => {
  const { label } = z.object({ label: z.enum(['A', 'B', 'C', 'D', 'E']).nullable() }).parse(await c.req.json());
  const db = c.get('db'); const sid = id(c.req.param('sid'));
  const ok = await db.execute(sql`select 1 from simulation_sessions ss join simulation_questions sq on sq.simulation_id = ss.simulation_id and sq.question_id = ${id(c.req.param('qid'))}
    where ss.id = ${sid} and ss.user_id = ${c.get('user').id} and ss.status = 'in_progress'`);
  if (!ok.rows.length) throw badRequest('Sessão encerrada ou questão inválida');
  await db.execute(sql`insert into simulation_answers (session_id, question_id, selected_label) values (${sid}, ${id(c.req.param('qid'))}, ${label})
    on conflict (session_id, question_id) do update set selected_label = excluded.selected_label, answered_at = now()`);
  return c.json({ ok: true });
});

learning.post('/simulation-sessions/:sid/finish', async (c) => c.json(await svc.finishSimulation(c.get('db'), c.get('user').id, id(c.req.param('sid')))));

learning.get('/simulation-sessions/:sid/result', async (c) => {
  const db = c.get('db'); const sid = id(c.req.param('sid'));
  const r = await db.execute(sql`select ss.*, sim.title, sim.kind, sr.*, rep.body report from simulation_sessions ss join simulations sim on sim.id = ss.simulation_id
    left join simulation_results sr on sr.session_id = ss.id left join simulation_reports rep on rep.session_id = ss.id where ss.id = ${sid} and ss.user_id = ${c.get('user').id}`);
  if (!r.rows.length) throw notFound();
  const qs = await db.execute(sql`select q.id, q.statement, q.origin, s.name subject, sa.selected_label, k.correct_label, k.annulled,
      (select json_agg(json_build_object('label', o.label, 'text', o.text) order by o.label) from question_options o where o.question_id = q.id) options,
      (select body from question_explanations e where e.question_id = q.id order by id desc limit 1) explanation
    from simulation_sessions ss join simulation_questions sq on sq.simulation_id = ss.simulation_id join questions q on q.id = sq.question_id join subjects s on s.id = q.subject_id
    left join answer_keys k on k.question_id = q.id left join simulation_answers sa on sa.session_id = ss.id and sa.question_id = q.id
    where ss.id = ${sid} order by sq.position`);
  return c.json({ ...(r.rows[0] as object), questions: qs.rows });
});

/* ───────── Caderno de erros ───────── */
learning.get('/errors', async (c) => c.json((await c.get('db').execute(sql`
  select e.id, e.question_id, e.note, e.times_wrong, e.resolved_at, e.updated_at, ec.slug category, ec.name category_name, q.statement, s.name subject, s.slug subject_slug, t.name topic, k.correct_label,
    (select json_agg(json_build_object('label', o.label, 'text', o.text) order by o.label) from question_options o where o.question_id = q.id) options
  from error_notebook e join questions q on q.id = e.question_id join subjects s on s.id = q.subject_id left join topics t on t.id = q.topic_id
  left join error_categories ec on ec.id = e.category_id left join answer_keys k on k.question_id = q.id
  where e.user_id = ${c.get('user').id} and s.contest_id = ${c.get('contest').id} ${c.req.query('status') === 'resolvidos' ? sql`and e.resolved_at is not null` : sql`and e.resolved_at is null`}
  order by e.times_wrong desc, e.updated_at desc limit 200`)).rows));
learning.get('/error-categories', async (c) => c.json((await c.get('db').execute(sql`select * from error_categories order by id`)).rows));
learning.put('/errors/:id', async (c) => {
  const b = z.object({ category: z.string().nullable().optional(), note: z.string().max(2000).nullable().optional(), resolved: z.boolean().optional() }).parse(await c.req.json());
  const r = await c.get('db').execute(sql`update error_notebook set category_id = case when ${b.category !== undefined} then (select id from error_categories where slug = ${b.category ?? null}) else category_id end,
    note = case when ${b.note !== undefined} then ${b.note ?? null} else note end,
    resolved_at = case when ${b.resolved ?? null}::boolean is null then resolved_at when ${b.resolved ?? false} then now() else null end, updated_at = now()
    where id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id} returning id`);
  if (!r.rows.length) throw notFound();
  return c.json({ ok: true });
});
learning.post('/errors', async (c) => {
  const b = z.object({ questionId: z.number().int().positive(), category: z.string().optional(), note: z.string().max(2000).optional() }).parse(await c.req.json());
  await svc.addToErrorNotebook(c.get('db'), c.get('user').id, b.questionId, b.category, b.note);
  return c.json({ ok: true }, 201);
});

/* ───────── Flashcards ───────── */
learning.get('/decks', async (c) => c.json((await c.get('db').execute(sql`
  select d.*, s.name subject, count(f.id) total, count(f.id) filter (where f.due <= now() and not f.suspended and f.state <> 0) due, count(f.id) filter (where f.state = 0) new_cards
  from flashcard_decks d left join subjects s on s.id = d.subject_id left join flashcards f on f.deck_id = d.id
  where d.user_id = ${c.get('user').id} and d.contest_id = ${c.get('contest').id} group by d.id, s.name order by d.created_at desc`)).rows));
learning.post('/decks', async (c) => {
  const b = z.object({ title: z.string().min(1).max(120), description: z.string().max(500).optional(), subjectSlug: z.string().optional(), cards: z.array(z.object({ front: z.string().min(1).max(2000), back: z.string().min(1).max(4000) })).max(500).default([]) }).parse(await c.req.json());
  return c.json(await svc.createDeck(c.get('db'), c.get('user').id, { ...b, origin: 'manual', contestId: c.get('contest').id }), 201);
});
learning.delete('/decks/:id', async (c) => { await c.get('db').execute(sql`delete from flashcard_decks where id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id}`); return c.json({ ok: true }); });
learning.get('/decks/:id/cards', async (c) => c.json((await c.get('db').execute(sql`select id, front, back, due, state, reps, lapses, suspended, origin from flashcards where deck_id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id} order by id`)).rows));
learning.post('/decks/:id/cards', async (c) => {
  const b = z.object({ front: z.string().min(1).max(2000), back: z.string().min(1).max(4000) }).parse(await c.req.json());
  const db = c.get('db'); const deckId = id(c.req.param('id'));
  const own = await db.execute(sql`select 1 from flashcard_decks where id = ${deckId} and user_id = ${c.get('user').id}`);
  if (!own.rows.length) throw notFound();
  const added = await svc.addCards(db, c.get('user').id, deckId, [b], 'manual');
  return c.json({ added }, 201);
});
learning.put('/cards/:id', async (c) => {
  const b = z.object({ front: z.string().min(1).max(2000).optional(), back: z.string().min(1).max(4000).optional(), suspended: z.boolean().optional() }).parse(await c.req.json());
  await c.get('db').execute(sql`update flashcards set front = coalesce(${b.front ?? null}, front), back = coalesce(${b.back ?? null}, back), suspended = coalesce(${b.suspended ?? null}, suspended) where id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id}`);
  return c.json({ ok: true });
});
learning.delete('/cards/:id', async (c) => { await c.get('db').execute(sql`delete from flashcards where id = ${id(c.req.param('id'))} and user_id = ${c.get('user').id}`); return c.json({ ok: true }); });

/** Fila de revisão unificada: flashcards vencidos + novos (limite diário) + itens agendados (questões, fórmulas, termos). */
learning.get('/review/queue', async (c) => {
  const db = c.get('db'); const u = c.get('user'); const deck = c.req.query('deck');
  const prefs = (await db.execute(sql`select coalesce((select daily_new_cards from user_preferences where user_id = ${u.id}), 20) n,
    coalesce((select desired_retention from user_preferences where user_id = ${u.id}), 0.9) r,
    (select count(*) from flashcard_reviews fr join flashcards f on f.id = fr.flashcard_id where fr.user_id = ${u.id} and fr.state_before = 0 and fr.reviewed_at::date = current_date) new_today`)).rows[0] as { n: number; r: number; new_today: number };
  const newLimit = Math.max(0, Number(prefs.n) - Number(prefs.new_today));
  const deckFilter = sql`and d.contest_id = ${c.get('contest').id} ${deck ? sql`and f.deck_id = ${Number(deck)}` : sql``}`;
  const cards = (await db.execute(sql`
    (select f.*, d.title deck, 'flashcard' item_type from flashcards f join flashcard_decks d on d.id = f.deck_id where f.user_id = ${u.id} and not f.suspended and f.state <> 0 and f.due <= now() ${deckFilter} order by f.due limit 100)
    union all
    (select f.*, d.title deck, 'flashcard' item_type from flashcards f join flashcard_decks d on d.id = f.deck_id where f.user_id = ${u.id} and not f.suspended and f.state = 0 ${deckFilter} order by f.id limit ${newLimit})`)).rows as Array<Record<string, unknown>>;
  const items = deck ? [] : (await db.execute(sql`
    select r.id, r.item_type, r.item_id, r.due, r.state, r.stability, r.difficulty, r.elapsed_days, r.scheduled_days, r.learning_steps, r.reps, r.lapses, r.last_review,
      case r.item_type
        when 'question' then (select json_build_object('front', q.statement, 'options', (select json_agg(json_build_object('label', o.label, 'text', o.text) order by o.label) from question_options o where o.question_id = q.id), 'answer', k.correct_label) from questions q left join answer_keys k on k.question_id = q.id where q.id = r.item_id)
        when 'formula' then (select json_build_object('front', 'Fórmula: ' || name, 'back', latex, 'latex', true, 'detail', description) from financial_formulas where id = r.item_id)
        when 'glossary' then (select json_build_object('front', coalesce(acronym || ' — ', '') || term, 'back', definition) from financial_glossary where id = r.item_id)
        when 'topic' then (select json_build_object('front', 'Revise o tópico: ' || t.name, 'back', s.name) from topics t join subjects s on s.id = t.subject_id where t.id = r.item_id)
      end content
    from review_schedule r where r.user_id = ${u.id} and r.due <= now() and ${svc.reviewItemInContest(c.get('contest').id)} order by r.due limit 50`)).rows;
  const retention = Number(prefs.r);
  const withPreview = (row: Record<string, unknown>) => ({ ...row, intervals: preview({ due: row.due as string, stability: Number(row.stability), difficulty: Number(row.difficulty), elapsedDays: Number(row.elapsed_days), scheduledDays: Number(row.scheduled_days), learningSteps: Number(row.learning_steps), reps: Number(row.reps), lapses: Number(row.lapses), state: Number(row.state), lastReview: row.last_review as string | null }, new Date(), retention) });
  return c.json({ cards: cards.map(withPreview), items: items.map((r) => withPreview(r as Record<string, unknown>)), newRemainingToday: newLimit });
});

learning.post('/cards/:id/review', async (c) => {
  const b = z.object({ rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]), durationMs: z.number().int().min(0).max(600_000).optional() }).parse(await c.req.json());
  const db = c.get('db'); const u = c.get('user'); const cid = id(c.req.param('id'));
  const row = (await db.execute(sql`select f.*, coalesce((select desired_retention from user_preferences where user_id = ${u.id}), 0.9) retention from flashcards f where f.id = ${cid} and f.user_id = ${u.id}`)).rows[0] as Record<string, unknown> | undefined;
  if (!row) throw notFound('Cartão não encontrado');
  const next = fsrsReview({ due: row.due as string, stability: Number(row.stability), difficulty: Number(row.difficulty), elapsedDays: Number(row.elapsed_days), scheduledDays: Number(row.scheduled_days), learningSteps: Number(row.learning_steps), reps: Number(row.reps), lapses: Number(row.lapses), state: Number(row.state), lastReview: row.last_review as string | null }, b.rating, new Date(), Number(row.retention));
  await db.execute(sql`update flashcards set due = ${next.due.toISOString()}, stability = ${next.stability}, difficulty = ${next.difficulty}, elapsed_days = ${next.elapsedDays}, scheduled_days = ${next.scheduledDays},
    learning_steps = ${next.learningSteps}, reps = ${next.reps}, lapses = ${next.lapses}, state = ${next.state}, last_review = now() where id = ${cid}`);
  await db.execute(sql`insert into flashcard_reviews (flashcard_id, user_id, rating, state_before, scheduled_days, stability, difficulty, duration_ms) values (${cid}, ${u.id}, ${b.rating}, ${Number(row.state)}, ${next.scheduledDays}, ${next.stability}, ${next.difficulty}, ${b.durationMs ?? null})`);
  await svc.logMemory(db, u.id, b.rating);
  const activity = await recordActivity(db, u.id, { xp: XP_RULES.flashcardReview, reason: 'Revisão de flashcard', refType: 'flashcard', refId: cid, metric: 'flashcards' });
  return c.json({ next, activity });
});

learning.post('/review-items/:id/rate', async (c) => {
  const b = z.object({ rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]) }).parse(await c.req.json());
  const db = c.get('db'); const u = c.get('user');
  const next = await svc.rateScheduledItem(db, u.id, id(c.req.param('id')), b.rating);
  const activity = await recordActivity(db, u.id, { xp: XP_RULES.flashcardReview, reason: 'Revisão espaçada', metric: 'flashcards' });
  return c.json({ next, activity });
});
learning.post('/review-items', async (c) => {
  const b = z.object({ itemType: z.enum(['question', 'formula', 'glossary', 'topic']), itemId: z.number().int().positive() }).parse(await c.req.json());
  await svc.scheduleReview(c.get('db'), c.get('user').id, b.itemType, b.itemId);
  return c.json({ ok: true }, 201);
});

/** Calendário de revisões: previsão de itens por dia (próximos 30 dias). */
learning.get('/review/calendar', async (c) => {
  const u = c.get('user'); const cid = c.get('contest').id;
  const inDeck = sql`f.deck_id in (select id from flashcard_decks where contest_id = ${cid})`; const inItems = svc.reviewItemInContest(cid);
  const r = await c.get('db').execute(sql`select g.d::date::text as day,
      (select count(*) from flashcards f where f.user_id = ${u.id} and ${inDeck} and not f.suspended and f.state <> 0 and f.due::date = g.d::date) + (case when g.d::date = current_date then (select count(*) from flashcards f where f.user_id = ${u.id} and ${inDeck} and not f.suspended and f.state <> 0 and f.due::date < current_date) else 0 end) cards,
      (select count(*) from review_schedule r where r.user_id = ${u.id} and ${inItems} and r.due::date = g.d::date) + (case when g.d::date = current_date then (select count(*) from review_schedule r where r.user_id = ${u.id} and ${inItems} and r.due::date < current_date) else 0 end) items,
      (select coalesce(sum(reviews), 0) from memory_performance m where m.user_id = ${u.id} and m.day = g.d::date) done
    from generate_series(current_date - 14, current_date + 30, interval '1 day') g(d)`);
  return c.json(r.rows);
});
