/**
 * Regras de negócio compartilhadas entre a API REST e as ferramentas do Mentor IA.
 * Tudo aqui é algorítmico (sem IA): correção, seleção de questões, estatísticas, planejamento e revisões.
 */
import { sql } from 'drizzle-orm';
import type { Db } from './db';
import { badRequest, notFound } from './errors';
import { recordActivity, XP_RULES } from './gamification';
import { review as fsrsReview } from './fsrs';
import { todayBR } from './dates';

/* ───────────── Questões ───────────── */
export async function answerQuestion(db: Db, userId: string, questionId: number, label: string | null, context: 'practice' | 'simulation' | 'review' | 'game', timeMs?: number, opts: { skipActivity?: boolean } = {}) {
  const r = await db.execute(sql`select q.id, q.subject_id, q.topic_id, q.status, k.correct_label, k.annulled
    from questions q left join answer_keys k on k.question_id = q.id where q.id = ${questionId}`);
  const q = r.rows[0] as { id: number; subject_id: number; topic_id: number | null; status: string; correct_label: string | null; annulled: boolean | null } | undefined;
  if (!q) throw notFound('Questão não encontrada');
  const annulled = Boolean(q.annulled) || q.status === 'annulled';
  const isCorrect = annulled ? true : (label != null && label === q.correct_label);
  await db.execute(sql`
    with a as (insert into question_attempts (user_id, question_id, selected_label, is_correct, time_ms, context)
      values (${userId}, ${questionId}, ${label}, ${isCorrect}, ${timeMs ?? null}, ${context}) returning 1),
    sp as (insert into subject_performance (user_id, subject_id, attempts, correct, last_attempt_at) values (${userId}, ${q.subject_id}, 1, ${isCorrect ? 1 : 0}, now())
      on conflict (user_id, subject_id) do update set attempts = subject_performance.attempts + 1, correct = subject_performance.correct + excluded.correct, last_attempt_at = now() returning 1)
    insert into topic_performance (user_id, topic_id, attempts, correct, last_attempt_at)
    select ${userId}, ${q.topic_id}, 1, ${isCorrect ? 1 : 0}, now() where ${q.topic_id}::int is not null
    on conflict (user_id, topic_id) do update set attempts = topic_performance.attempts + 1, correct = topic_performance.correct + excluded.correct, last_attempt_at = now()`);
  if (!isCorrect) {
    await addToErrorNotebook(db, userId, questionId);
  } else {
    await db.execute(sql`update error_notebook set resolved_at = now(), updated_at = now() where user_id = ${userId} and question_id = ${questionId} and resolved_at is null and times_wrong <= 1`);
  }
  const activity = opts.skipActivity ? null : await recordActivity(db, userId, { xp: isCorrect ? XP_RULES.questionCorrect : XP_RULES.questionWrong, reason: isCorrect ? 'Questão correta' : 'Questão respondida', refType: 'question', refId: questionId, metric: 'questions', correct: isCorrect ? 1 : 0 });
  return { isCorrect, correctLabel: q.correct_label, annulled, activity };
}

export async function addToErrorNotebook(db: Db, userId: string, questionId: number, categorySlug?: string, note?: string) {
  const exists = await db.execute(sql`select 1 from questions where id = ${questionId}`);
  if (!exists.rows.length) throw notFound('Questão não encontrada');
  await db.execute(sql`insert into error_notebook (user_id, question_id, category_id, note)
    values (${userId}, ${questionId}, (select id from error_categories where slug = ${categorySlug ?? null}), ${note ?? null})
    on conflict (user_id, question_id) do update set times_wrong = error_notebook.times_wrong + 1, resolved_at = null, updated_at = now(),
      category_id = coalesce(excluded.category_id, error_notebook.category_id), note = coalesce(excluded.note, error_notebook.note)`);
  await scheduleReview(db, userId, 'question', questionId);
}

/** Agenda (ou mantém) um item na revisão espaçada genérica. Novo item: vence agora. */
export async function scheduleReview(db: Db, userId: string, itemType: 'question' | 'formula' | 'glossary' | 'topic', itemId: number, dueInDays = 0) {
  await db.execute(sql`insert into review_schedule (user_id, item_type, item_id, due) values (${userId}, ${itemType}, ${itemId}, now() + make_interval(days => ${dueInDays}))
    on conflict (user_id, item_type, item_id) do update set due = least(review_schedule.due, excluded.due)`);
}

export async function rateScheduledItem(db: Db, userId: string, id: number, rating: 1 | 2 | 3 | 4, retention = 0.9) {
  const r = await db.execute(sql`select * from review_schedule where id = ${id} and user_id = ${userId}`);
  const row = r.rows[0] as Record<string, unknown> | undefined;
  if (!row) throw notFound('Item de revisão não encontrado');
  const next = fsrsReview({ due: row.due as string, stability: Number(row.stability), difficulty: Number(row.difficulty), elapsedDays: Number(row.elapsed_days), scheduledDays: Number(row.scheduled_days), learningSteps: Number(row.learning_steps), reps: Number(row.reps), lapses: Number(row.lapses), state: Number(row.state), lastReview: row.last_review as string | null }, rating, new Date(), retention);
  await db.execute(sql`update review_schedule set due = ${next.due.toISOString()}, stability = ${next.stability}, difficulty = ${next.difficulty}, elapsed_days = ${next.elapsedDays},
    scheduled_days = ${next.scheduledDays}, learning_steps = ${next.learningSteps}, reps = ${next.reps}, lapses = ${next.lapses}, state = ${next.state}, last_review = now() where id = ${id}`);
  await logMemory(db, userId, rating);
  return next;
}

export async function logMemory(db: Db, userId: string, rating: number) {
  const col: string = ({ 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' } as Record<number, string>)[rating] ?? 'good';
  await db.execute(sql`insert into memory_performance (user_id, day, reviews, again, hard, good, easy) values (${userId}, ${todayBR()}::date, 1, ${col === 'again' ? 1 : 0}, ${col === 'hard' ? 1 : 0}, ${col === 'good' ? 1 : 0}, ${col === 'easy' ? 1 : 0})
    on conflict (user_id, day) do update set reviews = memory_performance.reviews + 1, again = memory_performance.again + excluded.again, hard = memory_performance.hard + excluded.hard, good = memory_performance.good + excluded.good, easy = memory_performance.easy + excluded.easy`);
}

/* ───────────── Simulados ───────────── */
export type SimSource = 'random' | 'errors' | 'weak' | 'paper' | 'adaptive' | 'bb_distribution';
export interface CreateSimInput { contestId: number; title?: string; kind?: 'official' | 'adaptive' | 'custom' | 'mini' | 'errors'; source: SimSource; count: number; durationMinutes?: number; subjectSlugs?: string[]; examPaperId?: number; origins?: Array<'official' | 'ai' | 'manual'>; createdBy?: 'user' | 'ai' }

export async function createSimulation(db: Db, userId: string, input: CreateSimInput) {
  const count = Math.max(1, Math.min(input.count, 120));
  const origins = input.origins?.length ? input.origins : ['official', 'ai', 'manual'];
  const originList = sql.join(origins.map((o) => sql`${o}`), sql`, `);
  const subjFilter = input.subjectSlugs?.length ? sql`and q.subject_id in (select id from subjects where slug in (${sql.join(input.subjectSlugs.map((s) => sql`${s}`), sql`, `)}))` : sql``;
  // Isolamento por concurso: só questões das disciplinas do concurso ativo
  const base = sql`q.status = 'active' and q.origin in (${originList}) ${subjFilter} and q.subject_id in (select id from subjects where contest_id = ${input.contestId}) and exists (select 1 from answer_keys k where k.question_id = q.id and k.correct_label is not null)`;
  let ids: number[] = [];
  if (input.source === 'paper') {
    if (!input.examPaperId) throw badRequest('Informe a prova (examPaperId).');
    ids = (await db.execute(sql`select q.id from questions q join exam_papers p on p.id = q.exam_paper_id join exams e on e.id = p.exam_id where q.exam_paper_id = ${input.examPaperId} and e.contest_id = ${input.contestId} and q.status <> 'draft' order by q.number_in_paper`)).rows.map((r) => Number((r as { id: number }).id));
  } else if (input.source === 'errors') {
    ids = (await db.execute(sql`select q.id from error_notebook e join questions q on q.id = e.question_id where e.user_id = ${userId} and e.resolved_at is null and ${base}
      order by e.times_wrong desc, e.updated_at desc limit ${count}`)).rows.map((r) => Number((r as { id: number }).id));
  } else if (input.source === 'weak' || input.source === 'adaptive') {
    // Adaptativo: prioriza tópicos com menor taxa de acerto, questões não resolvidas e erros recentes.
    ids = (await db.execute(sql`
      select q.id from questions q
      left join topic_performance tp on tp.user_id = ${userId} and tp.topic_id = q.topic_id
      left join subject_performance sp on sp.user_id = ${userId} and sp.subject_id = q.subject_id
      where ${base}
      order by
        coalesce(tp.correct::float / nullif(tp.attempts, 0), coalesce(sp.correct::float / nullif(sp.attempts, 0), 0.5)) asc,
        (select count(*) from question_attempts a where a.user_id = ${userId} and a.question_id = q.id) asc,
        random()
      limit ${count}`)).rows.map((r) => Number((r as { id: number }).id));
  } else if (input.source === 'bb_distribution') {
    // Proporção de questões por disciplina conforme o edital (examQuestions).
    const subs = (await db.execute(sql`select id, exam_questions from subjects where exam_questions is not null and contest_id = ${input.contestId} order by sort`)).rows as Array<{ id: number; exam_questions: number }>;
    const total = subs.reduce((s, x) => s + x.exam_questions, 0) || 1;
    for (const s of subs) {
      const n = Math.max(1, Math.round((s.exam_questions / total) * count));
      const rows = await db.execute(sql`select id from questions q where ${base} and q.subject_id = ${s.id} order by random() limit ${n}`);
      ids.push(...rows.rows.map((r) => Number((r as { id: number }).id)));
    }
    ids = ids.slice(0, count);
  } else {
    ids = (await db.execute(sql`select id from questions q where ${base} order by random() limit ${count}`)).rows.map((r) => Number((r as { id: number }).id));
  }
  if (!ids.length) throw badRequest('Não há questões suficientes com gabarito validado para esses filtros. Importe provas oficiais ou gere questões inéditas com a IA.');
  const duration = input.durationMinutes ?? Math.max(5, Math.round(ids.length * 3)); // ~3 min/questão (BB: 5h para 70 questões + redação)
  const kind = input.kind ?? (input.source === 'paper' ? 'official' : input.source === 'errors' ? 'errors' : input.source === 'adaptive' || input.source === 'weak' ? 'adaptive' : ids.length <= 10 ? 'mini' : 'custom');
  const title = input.title ?? ({ official: 'Simulado oficial', adaptive: 'Simulado adaptativo', errors: 'Simulado das questões que mais erro', mini: 'Minissimulado', custom: 'Simulado personalizado' } as const)[kind];
  const sim = await db.execute(sql`insert into simulations (user_id, contest_id, title, kind, exam_paper_id, duration_minutes, config, created_by)
    values (${userId}, ${input.contestId}, ${title}, ${kind}, ${input.examPaperId ?? null}, ${duration}, ${JSON.stringify({ source: input.source, subjects: input.subjectSlugs ?? [], origins })}::jsonb, ${input.createdBy ?? 'user'}) returning id`);
  const simId = Number((sim.rows[0] as { id: number }).id);
  await db.execute(sql`insert into simulation_questions (simulation_id, question_id, position) select ${simId}, x.id, x.ord from unnest(${`{${ids.join(',')}}`}::int[]) with ordinality as x(id, ord)`);
  return { id: simId, title, kind, questionCount: ids.length, durationMinutes: duration };
}

export async function finishSimulation(db: Db, userId: string, sessionId: number) {
  const s = await db.execute(sql`select ss.*, sim.title from simulation_sessions ss join simulations sim on sim.id = ss.simulation_id where ss.id = ${sessionId} and ss.user_id = ${userId}`);
  const sess = s.rows[0] as { id: number; simulation_id: number; status: string; started_at: string } | undefined;
  if (!sess) throw notFound('Sessão não encontrada');
  if (sess.status === 'finished') return (await db.execute(sql`select * from simulation_results where session_id = ${sessionId}`)).rows[0];
  const rows = (await db.execute(sql`
    select sq.question_id, sa.selected_label, k.correct_label, coalesce(k.annulled, false) or q.status = 'annulled' annulled, s.name subject, s.weight, q.subject_id
    from simulation_questions sq join questions q on q.id = sq.question_id join subjects s on s.id = q.subject_id
    left join answer_keys k on k.question_id = q.id
    left join simulation_answers sa on sa.session_id = ${sessionId} and sa.question_id = sq.question_id
    where sq.simulation_id = ${sess.simulation_id} order by sq.position`)).rows as Array<{ question_id: number; selected_label: string | null; correct_label: string | null; annulled: boolean; subject: string; weight: number }>;
  let correct = 0, wrong = 0, blank = 0, annulled = 0, score = 0, maxScore = 0;
  const per: Record<string, { correct: number; total: number }> = {};
  for (const r of rows) {
    per[r.subject] ??= { correct: 0, total: 0 };
    per[r.subject].total++;
    maxScore += Number(r.weight);
    if (r.annulled) { annulled++; correct++; score += Number(r.weight); per[r.subject].correct++; continue; } // anulada: ponto atribuído a todos
    if (!r.selected_label) { blank++; continue; }
    if (r.selected_label === r.correct_label) { correct++; score += Number(r.weight); per[r.subject].correct++; } else wrong++;
  }
  const durationSeconds = Math.round((Date.now() - new Date(sess.started_at).getTime()) / 1000);
  await db.execute(sql`update simulation_sessions set status = 'finished', finished_at = now() where id = ${sessionId}`);
  await db.execute(sql`insert into simulation_results (session_id, correct, wrong, blank, annulled, score, per_subject, duration_seconds)
    values (${sessionId}, ${correct}, ${wrong}, ${blank}, ${annulled}, ${maxScore ? (score / maxScore) * 100 : 0}, ${JSON.stringify(per)}::jsonb, ${durationSeconds}) on conflict do nothing`);
  // Cada resposta vira tentativa (alimenta desempenho, caderno de erros e revisões)
  for (const r of rows) if (r.selected_label) await answerQuestion(db, userId, r.question_id, r.selected_label, 'simulation', undefined, { skipActivity: true });
  const activity = await recordActivity(db, userId, { xp: XP_RULES.simulationFinished + correct * 2, reason: 'Simulado concluído', refType: 'simulation', refId: sessionId, metric: 'simulations' });
  if (correct + wrong > 0) await recordActivity(db, userId, { xp: 0, reason: 'Questões do simulado', metric: 'questions', amount: correct + wrong - annulled, correct: correct - annulled });
  const report = buildSimulationReport(per, { correct, wrong, blank, annulled, total: rows.length, durationSeconds });
  await db.execute(sql`insert into simulation_reports (session_id, body, origin) values (${sessionId}, ${report}, 'computed') on conflict do nothing`);
  return { correct, wrong, blank, annulled, score: maxScore ? (score / maxScore) * 100 : 0, perSubject: per, durationSeconds, report, activity };
}

export function buildSimulationReport(per: Record<string, { correct: number; total: number }>, t: { correct: number; wrong: number; blank: number; annulled: number; total: number; durationSeconds: number }) {
  const entries = Object.entries(per).map(([name, v]) => ({ name, pct: v.total ? v.correct / v.total : 0, ...v })).sort((a, b) => a.pct - b.pct);
  const lines = [`Você acertou ${t.correct} de ${t.total} questões (${Math.round((t.correct / Math.max(1, t.total)) * 100)}%) em ${Math.round(t.durationSeconds / 60)} minutos.`];
  if (t.blank) lines.push(`${t.blank} questão(ões) ficaram em branco — treine a gestão do tempo.`);
  const weak = entries.filter((e) => e.pct < 0.6);
  if (weak.length) lines.push(`Prioridades de estudo: ${weak.map((w) => `${w.name} (${Math.round(w.pct * 100)}%)`).join(', ')}.`);
  const strong = entries.filter((e) => e.pct >= 0.8);
  if (strong.length) lines.push(`Pontos fortes: ${strong.map((w) => w.name).join(', ')}.`);
  lines.push('As questões erradas foram adicionadas ao Caderno de Erros e agendadas para revisão.');
  return lines.join('\n');
}

/* ───────────── Flashcards ───────────── */
export async function createDeck(db: Db, userId: string, input: { contestId: number; title: string; description?: string; subjectSlug?: string; topicId?: number; origin: 'manual' | 'ai' | 'system'; cards: Array<{ front: string; back: string; sourceChunkId?: number | null }> }) {
  const deck = await db.execute(sql`insert into flashcard_decks (user_id, contest_id, title, description, subject_id, topic_id, origin)
    values (${userId}, ${input.contestId}, ${input.title}, ${input.description ?? null}, (select id from subjects where slug = ${input.subjectSlug ?? null} and contest_id = ${input.contestId}), ${input.topicId ?? null}, ${input.origin}) returning id`);
  const deckId = Number((deck.rows[0] as { id: number }).id);
  const added = await addCards(db, userId, deckId, input.cards, input.origin);
  return { deckId, added };
}

export async function addCards(db: Db, userId: string, deckId: number, cards: Array<{ front: string; back: string; sourceChunkId?: number | null }>, origin: string) {
  if (!cards.length) return 0;
  const enc = new TextEncoder();
  const values = [];
  for (const c of cards) {
    const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${c.front.trim().toLowerCase()}|${c.back.trim().toLowerCase()}`));
    const hash = [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
    values.push(sql`(${deckId}, ${userId}, ${c.front.slice(0, 2000)}, ${c.back.slice(0, 4000)}, ${c.sourceChunkId ?? null}, ${origin}, ${hash})`);
  }
  const r = await db.execute(sql`insert into flashcards (deck_id, user_id, front, back, source_chunk_id, origin, content_hash) values ${sql.join(values, sql`, `)} on conflict do nothing returning id`);
  return r.rows.length;
}

/** Item da revisão espaçada pertence ao concurso? (questão/tópico pela disciplina; termo/fórmula pelo próprio concurso). */
export function reviewItemInContest(cid: number) {
  return sql`(case r.item_type
    when 'question' then exists (select 1 from questions q join subjects s on s.id = q.subject_id where q.id = r.item_id and s.contest_id = ${cid})
    when 'topic' then exists (select 1 from topics t join subjects s on s.id = t.subject_id where t.id = r.item_id and s.contest_id = ${cid})
    when 'glossary' then exists (select 1 from financial_glossary g where g.id = r.item_id and g.contest_id = ${cid})
    when 'formula' then exists (select 1 from financial_formulas f where f.id = r.item_id and f.contest_id = ${cid})
    else false end)`;
}

/* ───────────── Desempenho e memória educacional ───────────── */
export async function getPerformance(db: Db, userId: string, cid: number) {
  const inContest = sql`question_id in (select q.id from questions q join subjects s2 on s2.id = q.subject_id where s2.contest_id = ${cid})`;
  const r = await db.execute(sql`
    select
      (select coalesce(json_agg(x order by x.sort), '[]'::json) from (
        select s.slug, s.name, s.color, s.sort, s.exam_questions, coalesce(sp.attempts, 0) attempts, coalesce(sp.correct, 0) correct,
          case when coalesce(sp.attempts, 0) = 0 then null else round(sp.correct::numeric / sp.attempts, 3) end accuracy
        from subjects s left join subject_performance sp on sp.subject_id = s.id and sp.user_id = ${userId} where s.contest_id = ${cid}) x) subjects,
      (select count(*) from question_attempts where user_id = ${userId} and ${inContest}) total_attempts,
      (select count(*) filter (where is_correct) from question_attempts where user_id = ${userId} and ${inContest}) total_correct,
      (select count(*) from question_attempts where user_id = ${userId} and ${inContest} and created_at > now() - interval '7 days') attempts_7d,
      (select count(*) filter (where is_correct) from question_attempts where user_id = ${userId} and ${inContest} and created_at > now() - interval '7 days') correct_7d,
      (select coalesce(json_agg(r order by r.finished_at desc), '[]'::json) from (
        select sim.title, ss.finished_at, sr.score, sr.correct, sr.wrong, sr.blank from simulation_sessions ss join simulations sim on sim.id = ss.simulation_id
        join simulation_results sr on sr.session_id = ss.id where ss.user_id = ${userId} and sim.contest_id = ${cid} order by ss.finished_at desc limit 5) r) recent_simulations,
      (select count(*) from error_notebook where user_id = ${userId} and resolved_at is null and ${inContest}) open_errors`);
  return r.rows[0] as Record<string, unknown>;
}

export async function getWeakTopics(db: Db, userId: string, cid: number, limit = 8) {
  const r = await db.execute(sql`
    select t.id topic_id, t.name topic, s.name subject, s.slug subject_slug, tp.attempts, tp.correct,
      round(tp.correct::numeric / nullif(tp.attempts, 0), 3) accuracy
    from topic_performance tp join topics t on t.id = tp.topic_id join subjects s on s.id = t.subject_id
    where tp.user_id = ${userId} and tp.attempts >= 3 and s.contest_id = ${cid}
    order by tp.correct::float / nullif(tp.attempts, 0) asc, tp.attempts desc limit ${limit}`);
  const weak = r.rows;
  // Sem histórico suficiente: indica disciplinas de maior peso ainda não praticadas
  const untouched = await db.execute(sql`select s.name subject, s.slug subject_slug, s.exam_questions from subjects s
    where s.contest_id = ${cid} and not exists (select 1 from subject_performance sp where sp.subject_id = s.id and sp.user_id = ${userId}) order by s.exam_questions * s.weight desc nulls last limit 4`);
  return { weakTopics: weak, notPracticedSubjects: untouched.rows };
}

export async function getPendingReviews(db: Db, userId: string, cid: number) {
  const deckIn = sql`deck_id in (select id from flashcard_decks where user_id = ${userId} and contest_id = ${cid})`;
  const r = await db.execute(sql`
    select
      (select count(*) from flashcards where user_id = ${userId} and ${deckIn} and not suspended and due <= now()) flashcards_due,
      (select count(*) from flashcards where user_id = ${userId} and ${deckIn} and not suspended and due <= now() - interval '1 day' and state <> 0) flashcards_overdue,
      (select count(*) from flashcards where user_id = ${userId} and ${deckIn} and state = 0) flashcards_new,
      (select count(*) from review_schedule r where r.user_id = ${userId} and r.due <= now() and ${reviewItemInContest(cid)}) items_due,
      (select count(*) from error_notebook e where e.user_id = ${userId} and e.resolved_at is null and e.question_id in (select q.id from questions q join subjects s on s.id = q.subject_id where s.contest_id = ${cid})) open_errors,
      (select coalesce(json_agg(d), '[]'::json) from (select fd.id, fd.title, count(f.id) filter (where f.due <= now() and not f.suspended) due
        from flashcard_decks fd left join flashcards f on f.deck_id = fd.id where fd.user_id = ${userId} and fd.contest_id = ${cid} group by fd.id order by due desc limit 5) d) decks`);
  return r.rows[0] as Record<string, unknown>;
}

export async function getStudyStatistics(db: Db, userId: string, days = 30) {
  const r = await db.execute(sql`
    select
      (select coalesce(json_agg(x order by x.day), '[]'::json) from (
        select g.day::date::text as day, coalesce(s.minutes, 0) minutes, coalesce(s.questions, 0) questions, coalesce(s.correct, 0) correct, coalesce(s.flashcards, 0) flashcards, coalesce(s.xp, 0) xp
        from generate_series(current_date - (${days}::int - 1), current_date, interval '1 day') g(day)
        left join study_statistics s on s.user_id = ${userId} and s.day = g.day::date) x) series,
      (select row_to_json(l) from (select xp_total, level, streak_days, best_streak from user_levels where user_id = ${userId}) l) level,
      (select coalesce(sum(minutes), 0) from study_statistics where user_id = ${userId}) total_minutes`);
  return r.rows[0] as Record<string, unknown>;
}

/** Índice de Preparação (0–100): combina acerto ponderado pelo edital, cobertura, retenção e constância. Algorítmico e explicável. */
export async function readinessIndex(db: Db, userId: string, cid: number) {
  const r = await db.execute(sql`
    with s as (
      select s.id, s.exam_questions * s.weight w, coalesce(sp.attempts, 0) att, coalesce(sp.correct, 0) cor
      from subjects s left join subject_performance sp on sp.subject_id = s.id and sp.user_id = ${userId} where s.exam_questions is not null and s.contest_id = ${cid}
    )
    select
      coalesce(sum(w * (case when att = 0 then 0 else cor::float / att end) * least(1, att / 30.0)) / nullif(sum(w), 0), 0) accuracy,
      coalesce(sum(w * least(1, att / 50.0)) / nullif(sum(w), 0), 0) coverage,
      (select coalesce(avg(case when (good + easy + hard) + again = 0 then null else (good + easy + hard)::float / (good + easy + hard + again) end), 0) from memory_performance where user_id = ${userId} and day > current_date - 30) retention,
      (select count(*) from study_statistics where user_id = ${userId} and day > current_date - 14 and (minutes > 0 or questions > 0 or flashcards > 0)) / 14.0 consistency,
      (select count(*) from topics t join subjects s2 on s2.id = t.subject_id where s2.contest_id = ${cid} and t.lesson is not null) lesson_total,
      (select coalesce(sum(case up.status when 'reviewed' then 1 when 'mastered' then 1 when 'studying' then 0.5 else 0 end), 0) from topics t join subjects s2 on s2.id = t.subject_id
         join user_progress up on up.topic_id = t.id and up.user_id = ${userId} where s2.contest_id = ${cid} and t.lesson is not null) lesson_done,
      (select coalesce(sum(correct)::float / nullif(sum(correct + wrong), 0), 0) from game_sessions where user_id = ${userId} and contest_id = ${cid} and finished_at > now() - interval '30 days') game_accuracy
    from s`);
  const x = r.rows[0] as { accuracy: number; coverage: number; retention: number; consistency: number; lesson_total: number; lesson_done: number; game_accuracy: number };
  const parts = { accuracy: Number(x.accuracy), coverage: Number(x.coverage), retention: Number(x.retention), consistency: Math.min(1, Number(x.consistency)) };
  if (Number(x.lesson_total) > 0) {
    // Área de idiomas (sem edital): progresso no curso + acerto nos exercícios + retenção + constância
    const lessons = Number(x.lesson_done) / Number(x.lesson_total);
    const lp = { lessons, accuracy: Number(x.game_accuracy), retention: parts.retention, consistency: parts.consistency };
    const index = Math.round((lp.lessons * 0.4 + lp.accuracy * 0.3 + lp.retention * 0.15 + lp.consistency * 0.15) * 100);
    return { index, parts: lp, formula: '40% lições concluídas + 30% acerto nos exercícios (30 dias) + 15% retenção (FSRS) + 15% constância (14 dias)' };
  }
  const index = Math.round((parts.accuracy * 0.45 + parts.coverage * 0.2 + parts.retention * 0.15 + parts.consistency * 0.2) * 100);
  return { index, parts, formula: '45% acerto ponderado pelo edital (com fator de confiança) + 20% cobertura + 15% retenção (FSRS) + 20% constância (14 dias)' };
}

/* ───────────── Planejamento ───────────── */
/** Sessão personalizada para N minutos: revisões vencidas → erros → tópicos fracos → avanço no ciclo. */
export async function buildStudySession(db: Db, userId: string, cid: number, minutes: number, createdBy: 'user' | 'ai' = 'user') {
  minutes = Math.max(10, Math.min(minutes, 300));
  const pending = await getPendingReviews(db, userId, cid);
  const weak = await getWeakTopics(db, userId, cid, 4);
  const blocks: Array<{ kind: string; title: string; minutes: number; link: string; detail?: string }> = [];
  let left = minutes;
  const due = Number(pending.flashcards_due) + Number(pending.items_due);
  if (due > 0) { const m = Math.min(Math.ceil(due * 0.25) + 2, Math.round(minutes * 0.3)); blocks.push({ kind: 'review', title: `Revisar ${due} itens vencidos (FSRS)`, minutes: m, link: '/revisao' }); left -= m; }
  const errs = Number(pending.open_errors);
  if (errs > 0 && left > 8) { const m = Math.min(errs * 3, Math.round(minutes * 0.25)); blocks.push({ kind: 'errors', title: `Refazer ${Math.max(1, Math.floor(m / 3))} questões do Caderno de Erros`, minutes: m, link: '/caderno-de-erros' }); left -= m; }
  const weakTopics = weak.weakTopics as Array<{ topic: string; subject: string; subject_slug: string }>;
  const targets = weakTopics.length ? weakTopics.map((w) => ({ title: `${w.subject}: ${w.topic}`, slug: w.subject_slug })) : (weak.notPracticedSubjects as Array<{ subject: string; subject_slug: string }>).map((s) => ({ title: s.subject, slug: s.subject_slug }));
  for (const t of targets) {
    if (left < 8) break;
    const m = Math.min(left, Math.max(10, Math.round(minutes * 0.25)));
    blocks.push({ kind: 'questions', title: `Questões de ${t.title}`, minutes: m, link: `/questoes?disciplina=${t.slug}`, detail: `~${Math.floor(m / 3)} questões` });
    left -= m;
  }
  if (left >= 5) blocks.push({ kind: 'reading', title: 'Leitura ativa na Biblioteca + flashcards do tópico', minutes: left, link: '/biblioteca' });
  const r = await db.execute(sql`insert into study_sessions (user_id, contest_id, kind, planned_minutes, plan) values (${userId}, ${cid}, 'guided', ${minutes}, ${JSON.stringify({ blocks, createdBy })}::jsonb) returning id`);
  return { sessionId: Number((r.rows[0] as { id: number }).id), minutes, blocks };
}

/** Plano + ciclo de estudos: tempo semanal distribuído por peso no edital × (1 − acerto). */
export async function createStudyPlan(db: Db, userId: string, input: { contestId: number; weeklyHours: number; examDate?: string | null; title?: string; createdBy?: 'user' | 'ai' }) {
  const subs = (await db.execute(sql`select s.id, s.name, s.exam_questions, s.weight, coalesce(sp.attempts, 0) att, coalesce(sp.correct, 0) cor
    from subjects s left join subject_performance sp on sp.subject_id = s.id and sp.user_id = ${userId} where s.exam_questions is not null and s.contest_id = ${input.contestId} order by s.sort`)).rows as Array<{ id: number; name: string; exam_questions: number; weight: number; att: number; cor: number }>;
  const scored = subs.map((s) => { const acc = s.att >= 10 ? s.cor / s.att : 0.5; return { ...s, score: s.exam_questions * s.weight * (1.25 - acc) }; });
  const total = scored.reduce((a, s) => a + s.score, 0);
  const weeklyMinutes = Math.round(input.weeklyHours * 60);
  const cycle = scored.map((s) => ({ subjectId: s.id, name: s.name, minutes: Math.max(30, Math.round(((s.score / total) * weeklyMinutes) / 10) * 10) })).sort((a, b) => b.minutes - a.minutes);
  await db.execute(sql`update study_plans set active = false where user_id = ${userId} and active and contest_id = ${input.contestId}`);
  const p = await db.execute(sql`insert into study_plans (user_id, contest_id, title, exam_id, start_date, end_date, weekly_hours, config, created_by)
    values (${userId}, ${input.contestId}, ${input.title ?? 'Plano de estudos'}, (select id from exams where contest_id = ${input.contestId} and status in ('open', 'expected') order by year desc limit 1), current_date, ${input.examDate ?? null}, ${input.weeklyHours},
      ${JSON.stringify({ method: 'peso_edital x (1.25 - acerto)', cycle })}::jsonb, ${input.createdBy ?? 'user'}) returning id`);
  const planId = Number((p.rows[0] as { id: number }).id);
  await db.execute(sql`insert into study_cycles (plan_id, subject_id, minutes, position) select ${planId}, (c->>'subjectId')::int, (c->>'minutes')::int, ord
    from json_array_elements(${JSON.stringify(cycle)}::json) with ordinality as t(c, ord)`);
  return { planId, weeklyMinutes, cycle };
}
