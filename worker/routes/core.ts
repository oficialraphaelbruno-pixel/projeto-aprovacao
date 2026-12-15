import { WHY_THEME, WHY_SERVIDOR_THEME } from '../../database/seed/why-quotes';
import { NEWS_CONFIG, fetchContestUpdates } from '../lib/contest-news';
import { Hono } from 'hono';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import type { AppEnv } from '../env';
import { getPendingReviews, readinessIndex, getWeakTopics } from '../lib/services';
import { ensureMissions, xpForLevel } from '../lib/gamification';
import { todayBR } from '../lib/dates';
import { visibleContests } from '../lib/contest';
import { blockMaxLevel, levelRank } from '../lib/placement';
import { notFound } from '../lib/errors';

export const core = new Hono<AppEnv>();

core.get('/me', async (c) => {
  const u = c.get('user'); const db = c.get('db');
  const r = await db.execute(sql`select p.*, up.theme, up.pomodoro_focus, up.pomodoro_break, up.daily_new_cards, up.desired_retention, ct.slug active_contest
    from users u left join profiles p on p.user_id = u.id left join user_preferences up on up.user_id = u.id left join contests ct on ct.id = p.active_contest_id where u.id = ${u.id}`);
  return c.json({ user: u, profile: r.rows[0] ?? null });
});

/** Concursos disponíveis (áreas de estudo separadas) e escolha do concurso ativo — sincronizada entre dispositivos. */
core.get('/contests', async (c) => {
  const list = await visibleContests(c.get('db'), c.get('access'));
  return c.json(list.map((x) => ({ slug: x.slug, name: x.name, shortName: x.short_name, kind: x.kind, organization: x.organization, position: x.position, board: x.board, examDate: x.exam_date, theme: x.theme, logo: x.logo, icon: x.icon, info: x.info })));
});
core.put('/me/contest', async (c) => {
  const { slug } = z.object({ slug: z.string().min(2).max(80) }).parse(await c.req.json());
  const contest = (await visibleContests(c.get('db'), c.get('access'))).find((x) => x.slug === slug);
  if (!contest) throw notFound('Área não encontrada ou não liberada para sua conta');
  await c.get('db').execute(sql`insert into profiles (user_id, active_contest_id) values (${c.get('user').id}, ${contest.id})
    on conflict (user_id) do update set active_contest_id = excluded.active_contest_id, updated_at = now()`);
  return c.json({ ok: true, slug });
});

const profileSchema = z.object({
  displayName: z.string().max(80).nullable().optional(), examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  dailyMinutes: z.number().int().min(10).max(900).optional(), studyDays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  theme: z.enum(['system', 'light', 'dark']).optional(), pomodoroFocus: z.number().int().min(5).max(120).optional(), pomodoroBreak: z.number().int().min(1).max(60).optional(),
  dailyNewCards: z.number().int().min(0).max(200).optional(), desiredRetention: z.number().min(0.7).max(0.97).optional(),
});
core.put('/me', async (c) => {
  const u = c.get('user'); const db = c.get('db'); const b = profileSchema.parse(await c.req.json());
  await db.execute(sql`insert into profiles (user_id, display_name, exam_date, daily_minutes, study_days, target_exam_id) values (${u.id}, ${b.displayName ?? null}, ${b.examDate ?? null}, ${b.dailyMinutes ?? 120}, ${JSON.stringify(b.studyDays ?? [1, 2, 3, 4, 5, 6])}::jsonb, (select id from exams where contest_id = ${c.get('contest').id} order by year desc limit 1))
    on conflict (user_id) do update set display_name = coalesce(${b.displayName ?? null}, profiles.display_name), exam_date = case when ${b.examDate !== undefined} then ${b.examDate ?? null}::date else profiles.exam_date end,
      daily_minutes = coalesce(${b.dailyMinutes ?? null}, profiles.daily_minutes), study_days = coalesce(${b.studyDays ? JSON.stringify(b.studyDays) : null}::jsonb, profiles.study_days), updated_at = now()`);
  await db.execute(sql`insert into user_preferences (user_id, theme, pomodoro_focus, pomodoro_break, daily_new_cards, desired_retention) values (${u.id}, ${b.theme ?? 'system'}, ${b.pomodoroFocus ?? 25}, ${b.pomodoroBreak ?? 5}, ${b.dailyNewCards ?? 20}, ${b.desiredRetention ?? 0.9})
    on conflict (user_id) do update set theme = coalesce(${b.theme ?? null}, user_preferences.theme), pomodoro_focus = coalesce(${b.pomodoroFocus ?? null}, user_preferences.pomodoro_focus),
      pomodoro_break = coalesce(${b.pomodoroBreak ?? null}, user_preferences.pomodoro_break), daily_new_cards = coalesce(${b.dailyNewCards ?? null}, user_preferences.daily_new_cards),
      desired_retention = coalesce(${b.desiredRetention ?? null}, user_preferences.desired_retention), updated_at = now()`);
  return c.json({ ok: true });
});

/** Dashboard: uma única ida ao banco agregando todos os indicadores (economia de compute). */
core.get('/dashboard', async (c) => {
  const u = c.get('user'); const db = c.get('db'); const cid = c.get('contest').id;
  const qIn = sql`subject_id in (select id from subjects where contest_id = ${cid})`;
  const aIn = sql`question_id in (select q.id from questions q join subjects s on s.id = q.subject_id where s.contest_id = ${cid})`;
  await ensureMissions(db, u.id);
  const day = todayBR();
  // Partidas da Arena contam como estudo: minutos jogados e itens respondidos (acertos + erros), no concurso ativo.
  const gOn = (d: ReturnType<typeof sql>) => sql`gs.user_id = ${u.id} and gs.contest_id = ${cid} and gs.finished_at is not null and (gs.finished_at at time zone 'America/Sao_Paulo')::date = ${d}`;
  const gMin = sql`coalesce(sum(round(gs.duration_seconds / 60.0)), 0)::int`;
  const gQ = sql`coalesce(sum(gs.correct + gs.wrong), 0)::int`;
  const gC = sql`coalesce(sum(gs.correct), 0)::int`;
  const [main, pending, readiness, weak] = await Promise.all([
    db.execute(sql`
      select
        (select row_to_json(l) from (select xp_total, level, streak_days, best_streak, last_active_date from user_levels where user_id = ${u.id}) l) level,
        (select row_to_json(t) from (select
          (select coalesce(sum(actual_minutes), 0) from study_sessions where user_id = ${u.id} and contest_id = ${cid} and (started_at at time zone 'America/Sao_Paulo')::date = ${day}::date)
            + (select ${gMin} from game_sessions gs where ${gOn(sql`${day}::date`)}) minutes,
          (select count(*) from question_attempts a where a.user_id = ${u.id} and a.${aIn} and (a.created_at at time zone 'America/Sao_Paulo')::date = ${day}::date)
            + (select ${gQ} from game_sessions gs where ${gOn(sql`${day}::date`)}) questions,
          (select count(*) filter (where a.is_correct) from question_attempts a where a.user_id = ${u.id} and a.${aIn} and (a.created_at at time zone 'America/Sao_Paulo')::date = ${day}::date)
            + (select ${gC} from game_sessions gs where ${gOn(sql`${day}::date`)}) correct,
          (select ${gQ} from game_sessions gs where ${gOn(sql`${day}::date`)}) game_questions,
          (select count(*) from game_sessions gs where ${gOn(sql`${day}::date`)}) games,
          (select count(*) from flashcard_reviews fr join flashcards f on f.id = fr.flashcard_id join flashcard_decks d on d.id = f.deck_id where fr.user_id = ${u.id} and d.contest_id = ${cid} and (fr.reviewed_at at time zone 'America/Sao_Paulo')::date = ${day}::date) flashcards) t) today,
        (select coalesce(json_agg(x order by x.day), '[]'::json) from (
          select g.day::date::text as day,
            (select coalesce(sum(actual_minutes), 0) from study_sessions ss where ss.user_id = ${u.id} and ss.contest_id = ${cid} and (ss.started_at at time zone 'America/Sao_Paulo')::date = g.day::date)
              + (select ${gMin} from game_sessions gs where ${gOn(sql`g.day::date`)}) minutes,
            (select count(*) from question_attempts a where a.user_id = ${u.id} and a.${aIn} and (a.created_at at time zone 'America/Sao_Paulo')::date = g.day::date)
              + (select ${gQ} from game_sessions gs where ${gOn(sql`g.day::date`)}) questions,
            (select count(*) filter (where a.is_correct) from question_attempts a where a.user_id = ${u.id} and a.${aIn} and (a.created_at at time zone 'America/Sao_Paulo')::date = g.day::date)
              + (select ${gC} from game_sessions gs where ${gOn(sql`g.day::date`)}) correct
          from generate_series(${day}::date - 13, ${day}::date, interval '1 day') g(day)) x) last14,
        (select coalesce(json_agg(x order by x.sort), '[]'::json) from (select s.slug, s.name, s.color, s.sort, s.exam_questions, coalesce(sp.attempts, 0) attempts, coalesce(sp.correct, 0) correct,
          (select count(*) from topics t where t.subject_id = s.id)::int topic_count,
          (select count(*) from topics t join user_progress up on up.topic_id = t.id and up.user_id = ${u.id} where t.subject_id = s.id and up.status in ('reviewed', 'mastered'))::int topics_done
          from subjects s left join subject_performance sp on sp.subject_id = s.id and sp.user_id = ${u.id} where s.contest_id = ${cid}) x) subjects,
        (select coalesce(json_agg(t order by t.period desc, t.id), '[]'::json) from (select id, period, title, metric, target, progress, xp_reward, completed_at from daily_tasks
          where user_id = ${u.id} and ((period = 'daily' and period_start = ${day}::date) or (period = 'weekly' and period_start = date_trunc('week', ${day}::date)::date))) t) missions,
        (select row_to_json(p) from (select display_name, exam_date, daily_minutes from profiles where user_id = ${u.id}) p) profile,
        (select coalesce(json_agg(g), '[]'::json) from (select id, kind, title, description, target_value, target_date from user_goals where user_id = ${u.id} and achieved_at is null order by id limit 6) g) goals,
        (select row_to_json(sr) from (select sim.title, sr.score, ss.finished_at from simulation_results sr join simulation_sessions ss on ss.id = sr.session_id join simulations sim on sim.id = ss.simulation_id where ss.user_id = ${u.id} and sim.contest_id = ${cid} order by ss.finished_at desc limit 1) sr) last_simulation,
        (select count(*) from questions where status = 'active' and ${qIn}) question_bank,
        (select count(*) from questions where status = 'active' and origin = 'official' and ${qIn}) official_questions,
        (select count(*) from study_materials where contest_id = ${cid}) materials,
        (select coalesce(json_agg(x), '[]'::json) from (select t.name, s.slug subject_slug, s.name subject, s.block from topics t join subjects s on s.id = t.subject_id
          left join user_progress up on up.topic_id = t.id and up.user_id = ${u.id}
          where s.contest_id = ${cid} and t.lesson is not null and coalesce(up.status, 'not_started') not in ('reviewed', 'mastered') order by s.sort, t.sort limit 80) x) pending_lessons,
        (select row_to_json(p) from (select level, correct, total, created_at from placement_results where user_id = ${u.id} and contest_id = ${cid} order by id desc limit 1) p) placement`),
    getPendingReviews(db, u.id, cid), readinessIndex(db, u.id, cid), getWeakTopics(db, u.id, cid, 3),
  ]);
  const m = main.rows[0] as Record<string, unknown> & { level: { xp_total: number; level: number } | null };
  const level = m.level ?? { xp_total: 0, level: 1, streak_days: 0, best_streak: 0 };
  const lvl = (level as { level: number }).level;
  // Recomendações determinísticas (sem IA)
  const recs: Array<{ title: string; reason: string; link: string }> = [];
  if (Number(pending.flashcards_due) + Number(pending.items_due) > 0) recs.push({ title: `Fazer ${Number(pending.flashcards_due) + Number(pending.items_due)} revisões pendentes`, reason: 'Revisar no momento certo maximiza a retenção (FSRS).', link: '/revisao' });
  const wt = weak.weakTopics as Array<{ topic: string; subject: string; subject_slug: string; accuracy: number }>;
  if (wt[0]) recs.push({ title: `Reforçar ${wt[0].topic}`, reason: `Acerto de ${Math.round(Number(wt[0].accuracy) * 100)}% em ${wt[0].subject}.`, link: `/questoes?disciplina=${wt[0].subject_slug}` });
  const np = weak.notPracticedSubjects as Array<{ subject: string; subject_slug: string }>;
  if (c.get('contest').kind === 'idioma') {
    const placement = m.placement as { level: string } | null;
    const pend = (m.pending_lessons ?? []) as Array<{ name: string; subject: string; subject_slug: string; block: string | null }>;
    // Trilha pelo nível: pula unidades abaixo do nível do teste (ex.: quem é A2 não precisa refazer as unidades só de A1)
    const nl = pend.find((l) => !placement || levelRank(blockMaxLevel(l.block)) >= levelRank(placement.level)) ?? pend[0] ?? null;
    if (!placement) recs.push({ title: 'Fazer o teste de nivelamento', reason: 'Em ~5 minutos descobrimos seu nível e ajustamos a trilha.', link: '/nivelamento' });
    if (nl) recs.push({ title: `Lição: ${nl.name}`, reason: `Próxima lição de ${nl.subject}${placement ? ` (trilha do nível ${placement.level})` : ''}. Leia, ouça os exemplos e marque como concluída.`, link: `/trilhas/${nl.subject_slug}` });
    recs.push({ title: 'Treinar a fala: Fale a Frase', reason: 'Falar em voz alta fixa vocabulário e pronúncia.', link: '/arena/fale-a-frase' });
    recs.push({ title: 'Conversa por voz com IA', reason: 'Role-play com correção no final: o treino mais próximo da fluência.', link: '/conversa' });
    recs.push({ title: 'Escrever um texto curto', reason: 'A IA corrige e explica cada erro.', link: '/escrita' });
  } else {
    if (np[0]) recs.push({ title: `Começar ${np[0].subject}`, reason: 'Disciplina de peso no edital ainda sem questões resolvidas.', link: `/trilhas/${np[0].subject_slug}` });
    if (Number(pending.open_errors) > 0) recs.push({ title: `Refazer ${pending.open_errors} questões do Caderno de Erros`, reason: 'Erros revisados viram acertos na prova.', link: '/caderno-de-erros' });
    if (!m.last_simulation) recs.push({ title: 'Fazer seu primeiro minissimulado', reason: 'Diagnóstico inicial para calibrar o plano.', link: '/simulados' });
  }
  return c.json({ ...m, level: { ...level, nextLevelXp: xpForLevel(lvl + 1), currentLevelXp: xpForLevel(lvl) }, pending, readiness, recommendations: recs.slice(0, 4) });
});

/** Frase do dia: rotação determinística pela data (sem IA). ?offset permite alternar manualmente. */
core.get('/quotes/today', async (c) => {
  const db = c.get('db');
  const offset = Number(c.req.query('offset') ?? 0) || 0;
  const kind = c.get('contest').kind;
  const filter = kind === 'idioma' ? sql`and theme in ('idiomas', ${`idioma:${c.get('contest').slug}`})`
    : sql`and theme not in (${WHY_THEME}, ${WHY_SERVIDOR_THEME}, 'idiomas') and theme not like 'idioma:%' ${kind === 'bancario' ? sql`` : sql`and theme <> 'carreira bancária'`}`;
  const all = (await db.execute(sql`select id, text, theme from motivational_quotes where active ${filter} order by id`)).rows as Array<{ id: number; text: string; theme: string }>;
  if (!all.length) return c.json(null);
  const dayNumber = Math.floor(new Date(`${todayBR()}T00:00:00Z`).getTime() / 86_400_000);
  const idx = (((dayNumber + offset) % all.length) + all.length) % all.length;
  return c.json({ ...all[idx], index: idx + 1, total: all.length });
});

/** Frases de impacto da aba “Por que eu quero passar?” (rotação determinística; ?offset alterna). */
core.get('/quotes/why', async (c) => {
  const offset = Number(c.req.query('offset') ?? 0) || 0;
  const servidor = c.get('contest').kind === 'prefeitura';
  const kind = c.get('contest').kind;
  const themes = kind === 'idioma' ? sql`theme in ('idiomas', ${`idioma:${c.get('contest').slug}`})` : sql`(theme = ${WHY_THEME} ${servidor ? sql`or theme = ${WHY_SERVIDOR_THEME}` : sql``})`;
  const all = (await c.get('db').execute(sql`select id, text, theme from motivational_quotes where active and ${themes} order by id`)).rows as Array<{ id: number; text: string; theme: string }>;
  if (!all.length) return c.json(null);
  const dayNumber = Math.floor(new Date(`${todayBR()}T00:00:00Z`).getTime() / 86_400_000);
  const idx = ((((dayNumber * 7) + offset) % all.length) + all.length) % all.length;
  return c.json({ ...all[idx], index: idx + 1, total: all.length });
});

const goalSchema = z.object({ kind: z.enum(['why', 'financial', 'personal', 'career']), title: z.string().min(2).max(200), description: z.string().max(2000).nullable().optional(), targetValue: z.number().nonnegative().nullable().optional(), targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional() });
core.get('/goals', async (c) => c.json((await c.get('db').execute(sql`select * from user_goals where user_id = ${c.get('user').id} order by achieved_at nulls first, id`)).rows));
core.post('/goals', async (c) => {
  const b = goalSchema.parse(await c.req.json());
  const r = await c.get('db').execute(sql`insert into user_goals (user_id, kind, title, description, target_value, target_date) values (${c.get('user').id}, ${b.kind}, ${b.title}, ${b.description ?? null}, ${b.targetValue ?? null}, ${b.targetDate ?? null}) returning *`);
  return c.json(r.rows[0], 201);
});
core.put('/goals/:id', async (c) => {
  const b = goalSchema.partial().extend({ achieved: z.boolean().optional() }).parse(await c.req.json());
  const r = await c.get('db').execute(sql`update user_goals set title = coalesce(${b.title ?? null}, title), description = coalesce(${b.description ?? null}, description),
    target_value = coalesce(${b.targetValue ?? null}, target_value), target_date = coalesce(${b.targetDate ?? null}::date, target_date),
    achieved_at = case when ${b.achieved ?? null}::boolean is null then achieved_at when ${b.achieved ?? false} then now() else null end
    where id = ${Number(c.req.param('id'))} and user_id = ${c.get('user').id} returning *`);
  if (!r.rows.length) throw notFound();
  return c.json(r.rows[0]);
});
core.delete('/goals/:id', async (c) => { await c.get('db').execute(sql`delete from user_goals where id = ${Number(c.req.param('id'))} and user_id = ${c.get('user').id}`); return c.json({ ok: true }); });

/* Conteúdo de referência (cacheável) */
core.get('/subjects', async (c) => {
  const u = c.get('user');
  const r = await c.get('db').execute(sql`select s.*, coalesce((select json_agg(json_build_object('id', t.id, 'name', t.name, 'slug', t.slug, 'incidence', t.incidence,
      'status', coalesce(up.status, 'not_started'), 'attempts', coalesce(tp.attempts, 0), 'correct', coalesce(tp.correct, 0), 'lesson', t.lesson) order by t.sort)
    from topics t left join user_progress up on up.topic_id = t.id and up.user_id = ${u.id} left join topic_performance tp on tp.topic_id = t.id and tp.user_id = ${u.id}
    where t.subject_id = s.id), '[]'::json) topics,
    (select count(*) from questions q where q.subject_id = s.id and q.status = 'active') question_count,
    (select count(*) from study_materials m where m.subject_id = s.id) material_count
    from subjects s where s.contest_id = ${c.get('contest').id} order by s.sort`);
  return c.json(r.rows);
});
core.put('/topics/:id/progress', async (c) => {
  const { status } = z.object({ status: z.enum(['not_started', 'studying', 'reviewed', 'mastered']) }).parse(await c.req.json());
  await c.get('db').execute(sql`insert into user_progress (user_id, topic_id, status) values (${c.get('user').id}, ${Number(c.req.param('id'))}, ${status})
    on conflict (user_id, topic_id) do update set status = excluded.status, updated_at = now()`);
  return c.json({ ok: true });
});
core.get('/glossary', async (c) => {
  const q = c.req.query('q')?.trim();
  const r = await c.get('db').execute(sql`select g.id, g.term, g.acronym, g.definition, g.category, g.example, s.name subject from financial_glossary g left join subjects s on s.id = g.subject_id
    where g.contest_id = ${c.get('contest').id} ${q ? sql`and (g.term ilike ${'%' + q + '%'} or g.acronym ilike ${'%' + q + '%'} or g.definition ilike ${'%' + q + '%'})` : sql``} order by g.term`);
  c.header('cache-control', 'private, max-age=300');
  return c.json(r.rows);
});
core.get('/formulas', async (c) => { c.header('cache-control', 'private, max-age=300'); return c.json((await c.get('db').execute(sql`select * from financial_formulas where contest_id = ${c.get('contest').id} order by category, id`)).rows); });
core.get('/exams', async (c) => c.json((await c.get('db').execute(sql`select e.*, i.name institution, i.acronym, b.name board,
  (select json_agg(json_build_object('id', p.id, 'name', p.name)) from exam_positions p where p.exam_id = e.id) positions,
  (select coalesce(json_agg(json_build_object('id', ep.id, 'title', ep.title, 'year', ep.year, 'status', ep.status, 'totalQuestions', ep.total_questions, 'durationMinutes', ep.duration_minutes, 'sourceUrl', ep.source_url,
     'imported', (select count(*) from questions q where q.exam_paper_id = ep.id and q.status <> 'draft'))), '[]'::json) from exam_papers ep where ep.exam_id = e.id) papers,
  (select coalesce(json_agg(n), '[]'::json) from exam_notices n where n.exam_id = e.id) notices
  from exams e join institutions i on i.id = e.institution_id left join institutions b on b.id = e.board_id where e.contest_id = ${c.get('contest').id} order by e.year desc`)).rows));
/**
 * Atualizações do concurso ativo. Ao abrir a aba de notícias, busca novidades nas fontes públicas
 * (no máximo a cada 30 min; “verificar agora” a cada 3 min). A reserva atômica em contests.news_checked_at
 * evita buscas duplicadas em paralelo.
 */
core.get('/contest-updates', async (c) => {
  const db = c.get('db'); const contest = c.get('contest');
  const force = c.req.query('refresh') === '1';
  const wait = force ? sql`interval '3 minutes'` : sql`interval '30 minutes'`;
  let fetched = false; let failures = 0;
  if (NEWS_CONFIG[contest.slug]) {
    const claim = (await db.execute(sql`update contests set news_checked_at = now() where id = ${contest.id} and (news_checked_at is null or news_checked_at < now() - ${wait}) returning id`)).rows;
    if (claim.length) {
      const r = await fetchContestUpdates(contest.slug);
      fetched = true; failures = r.failures;
      if (r.items.length) {
        await db.execute(sql`insert into contest_updates (contest_id, title, url, source, official, published_at)
          select ${contest.id}, x.title, x.url, x.source, x.official, x.published_at::timestamptz
          from jsonb_to_recordset(${JSON.stringify(r.items.map((i) => ({ title: i.title, url: i.url, source: i.source, official: i.official, published_at: i.publishedAt })))}::jsonb)
            as x(title text, url text, source text, official boolean, published_at text)
          on conflict (contest_id, url) do update set title = excluded.title, published_at = coalesce(excluded.published_at, contest_updates.published_at)`);
      } else if (failures) {
        // nenhuma fonte respondeu: libera nova tentativa no próximo acesso
        await db.execute(sql`update contests set news_checked_at = null where id = ${contest.id}`);
      }
    }
  }
  const rows = (await db.execute(sql`with base as (select min(created_at) as first_seen from contest_updates where contest_id = ${contest.id})
    select u.id, u.title, u.url, u.source, u.official, u.published_at, u.created_at,
      (u.created_at > base.first_seen + interval '2 minutes' and u.created_at > now() - interval '7 days') as is_new
    from contest_updates u, base where u.contest_id = ${contest.id}
    order by u.official desc, u.published_at desc nulls last, u.id desc limit 60`)).rows;
  const checked = (await db.execute(sql`select news_checked_at from contests where id = ${contest.id}`)).rows[0] as { news_checked_at: string | null } | undefined;
  return c.json({ supported: Boolean(NEWS_CONFIG[contest.slug]), checkedAt: checked?.news_checked_at ?? null, fetched, failures, items: rows });
});

core.get('/news', async (c) => c.json((await c.get('db').execute(sql`select * from financial_news where contest_id = ${c.get('contest').id} order by published_at desc nulls last, id desc limit 50`)).rows));

/** Raio-X da banca + ranking de incidência: calculados a partir das questões oficiais importadas. */
core.get('/bank-xray', async (c) => {
  const db = c.get('db'); const cid = c.get('contest').id;
  const qIn = sql`q.subject_id in (select id from subjects where contest_id = ${cid})`;
  const r = await db.execute(sql`
    select
      (select count(*) from questions q where q.origin = 'official' and q.status <> 'draft' and ${qIn}) official_total,
      (select coalesce(json_agg(x order by x.n desc), '[]'::json) from (select s.name subject, count(*) n from questions q join subjects s on s.id = q.subject_id where q.origin = 'official' and ${qIn} group by s.name) x) by_subject,
      (select coalesce(json_agg(x order by x.n desc), '[]'::json) from (select t.name topic, s.name subject, count(*) n from questions q join topics t on t.id = q.topic_id join subjects s on s.id = t.subject_id where q.origin = 'official' and ${qIn} group by t.name, s.name order by n desc limit 25) x) by_topic,
      (select coalesce(json_agg(x order by x.year), '[]'::json) from (select p.year, count(*) n from questions q join exam_papers p on p.id = q.exam_paper_id where q.origin = 'official' and ${qIn} group by p.year) x) by_year,
      (select coalesce(json_agg(x), '[]'::json) from (select k.correct_label label, count(*) n from questions q join answer_keys k on k.question_id = q.id where q.origin = 'official' and ${qIn} and k.correct_label is not null group by k.correct_label order by k.correct_label) x) answer_distribution,
      (select count(*) from questions q join answer_keys k on k.question_id = q.id where q.origin = 'official' and ${qIn} and k.annulled) annulled,
      (select coalesce(json_agg(x order by x.sort), '[]'::json) from (select s.name subject, s.exam_questions, s.weight, s.sort, s.block from subjects s where s.contest_id = ${cid}) x) syllabus_weights`);
  return c.json({ ...(r.rows[0] as object), contest: { name: c.get('contest').name, board: c.get('contest').board } });
});
