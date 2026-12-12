/** XP, níveis, sequência, missões e conquistas — calculados no backend (nada de IA, nada confiado ao cliente). */
import { sql } from 'drizzle-orm';
import type { Db } from './db';
import { todayBR, weekStartBR, addDays } from './dates';

export const XP_RULES = {
  questionCorrect: 10, questionWrong: 2, flashcardReview: 3, simulationFinished: 50, focusMinute: 1,
  gameCorrect: 4, gameFinished: 10, gameStreakBonus: 2, gameMaxXp: 80, mission: 0, essay: 30,
} as const;

/** XP de uma partida da Arena: 10 de base + 4 por acerto + 2 por acerto seguido (até 10), limitado a 80 por partida. */
export function gameXp(correct: number, maxStreak: number) {
  return Math.min(XP_RULES.gameMaxXp, XP_RULES.gameFinished + correct * XP_RULES.gameCorrect + Math.min(maxStreak, 10) * XP_RULES.gameStreakBonus);
}

/** Nível n exige 100·n·(n−1)/2·1.5 XP acumulado (curva suave). */
export function levelForXp(xp: number) { let level = 1; while (xpForLevel(level + 1) <= xp) level++; return level; }
export function xpForLevel(level: number) { return Math.round(75 * level * (level - 1)); }

export type Metric = 'questions' | 'flashcards' | 'minutes' | 'games' | 'simulations';

const MISSIONS: Record<'daily' | 'weekly', Array<{ metric: Metric; title: string; target: number; xp: number }>> = {
  daily: [
    { metric: 'questions', title: 'Resolver 20 questões', target: 20, xp: 40 },
    { metric: 'flashcards', title: 'Revisar 30 flashcards', target: 30, xp: 30 },
    { metric: 'minutes', title: 'Estudar 60 minutos com foco', target: 60, xp: 40 },
    { metric: 'games', title: 'Jogar 1 partida na Arena', target: 1, xp: 15 },
  ],
  weekly: [
    { metric: 'questions', title: 'Resolver 150 questões na semana', target: 150, xp: 200 },
    { metric: 'simulations', title: 'Concluir 1 simulado', target: 1, xp: 150 },
    { metric: 'minutes', title: 'Estudar 8 horas na semana', target: 480, xp: 200 },
    { metric: 'flashcards', title: 'Revisar 200 flashcards', target: 200, xp: 150 },
  ],
};

export async function ensureMissions(db: Db, userId: string) {
  const day = todayBR(); const week = weekStartBR();
  const rows = [
    ...MISSIONS.daily.map((m) => ({ ...m, period: 'daily', start: day })),
    ...MISSIONS.weekly.map((m) => ({ ...m, period: 'weekly', start: week })),
  ];
  const values = sql.join(rows.map((m) => sql`(${userId}, ${m.period}, ${m.start}::date, ${m.metric}, ${m.title}, ${m.target}, ${m.xp})`), sql`, `);
  await db.execute(sql`insert into daily_tasks (user_id, period, period_start, metric, title, target, xp_reward) values ${values} on conflict do nothing`);
}

/**
 * Registra atividade: XP, estatística diária, sequência, missões e conquistas.
 * Executa poucas queries agregadas para economizar compute do Neon.
 */
/**
 * Registra uma atividade: XP, estatística diária, missões e sequência — tudo em um único comando SQL.
 * `also` soma métricas extras da mesma atividade (ex.: uma partida da Arena também conta minutos e questões).
 */
export async function recordActivity(db: Db, userId: string, opts: { xp: number; reason: string; refType?: string; refId?: string | number; metric?: Metric; amount?: number; correct?: number; also?: Partial<Record<Metric, number>> }) {
  const day = todayBR();
  const yesterday = addDays(day, -1);
  const amount = opts.amount ?? 1;
  const amounts: Partial<Record<Metric, number>> = {};
  for (const [k, v] of Object.entries(opts.also ?? {}) as Array<[Metric, number]>) if (v > 0) amounts[k] = (amounts[k] ?? 0) + v;
  if (opts.metric) amounts[opts.metric] = (amounts[opts.metric] ?? 0) + amount;
  const stat = { minutes: amounts.minutes ?? 0, questions: amounts.questions ?? 0, correct: opts.correct ?? 0, flashcards: amounts.flashcards ?? 0 };
  const metricRows = Object.entries(amounts) as Array<[Metric, number]>;
  const metricValues = metricRows.length ? sql.join(metricRows.map(([m, v]) => sql`(${m}::text, ${v}::int)`), sql`, `) : sql`('__none__'::text, 0)`;

  await ensureMissions(db, userId);
  const res = await db.execute(sql`
    with xp as (
      insert into xp_transactions (user_id, amount, reason, ref_type, ref_id)
      select ${userId}, ${opts.xp}, ${opts.reason}, ${opts.refType ?? null}, ${opts.refId != null ? String(opts.refId) : null}
      where ${opts.xp} > 0 returning amount
    ), st as (
      insert into study_statistics (user_id, day, minutes, questions, correct, flashcards, xp)
      values (${userId}, ${day}::date, ${stat.minutes}, ${stat.questions}, ${stat.correct}, ${stat.flashcards}, ${opts.xp})
      on conflict (user_id, day) do update set minutes = study_statistics.minutes + excluded.minutes, questions = study_statistics.questions + excluded.questions,
        correct = study_statistics.correct + excluded.correct, flashcards = study_statistics.flashcards + excluded.flashcards, xp = study_statistics.xp + excluded.xp
      returning 1
    ), mis as (
      update daily_tasks dt set progress = least(dt.target, dt.progress + v.amt),
        completed_at = case when dt.completed_at is null and dt.progress + v.amt >= dt.target then now() else dt.completed_at end
      from (values ${metricValues}) as v(metric, amt)
      where dt.user_id = ${userId} and dt.metric = v.metric and dt.completed_at is null
        and ((dt.period = 'daily' and dt.period_start = ${day}::date) or (dt.period = 'weekly' and dt.period_start = ${weekStartBR()}::date))
      returning dt.title, dt.xp_reward, dt.completed_at
    )
    insert into user_levels (user_id, xp_total, level, streak_days, best_streak, last_active_date)
    values (${userId}, ${opts.xp} + coalesce((select sum(xp_reward) from mis where completed_at is not null), 0), 1, 1, 1, ${day}::date)
    on conflict (user_id) do update set
      xp_total = user_levels.xp_total + excluded.xp_total,
      streak_days = case when user_levels.last_active_date = ${day}::date then user_levels.streak_days
                         when user_levels.last_active_date = ${yesterday}::date then user_levels.streak_days + 1 else 1 end,
      best_streak = greatest(user_levels.best_streak, case when user_levels.last_active_date = ${yesterday}::date then user_levels.streak_days + 1 else user_levels.streak_days end),
      last_active_date = ${day}::date
    returning xp_total, streak_days, (select coalesce(json_agg(json_build_object('title', title, 'xp', xp_reward)), '[]'::json) from mis where completed_at is not null) as missions`);
  const row = res.rows[0] as { xp_total: number; streak_days: number; missions: Array<{ title: string; xp: number }> };
  const completedMissions = row.missions ?? [];
  if (completedMissions.length) {
    await db.execute(sql`insert into xp_transactions (user_id, amount, reason, ref_type) select ${userId}, (m->>'xp')::int, 'Missão: ' || (m->>'title'), 'mission' from json_array_elements(${JSON.stringify(completedMissions)}::json) m`);
  }
  const level = levelForXp(row.xp_total);
  await db.execute(sql`update user_levels set level = ${level} where user_id = ${userId} and level <> ${level}`);
  const unlocked = await checkAchievements(db, userId);
  return { xpTotal: row.xp_total, level, streak: row.streak_days, completedMissions, unlocked };
}

export async function checkAchievements(db: Db, userId: string) {
  const res = await db.execute(sql`
    with m as (
      select
        (select count(*) from question_attempts where user_id = ${userId}) as questions,
        (select count(*) from simulation_sessions where user_id = ${userId} and status = 'finished') as simulations,
        (select count(*) from flashcard_reviews where user_id = ${userId}) as reviews,
        (select coalesce(max(best_streak), 0) from user_levels where user_id = ${userId}) as streak,
        (select count(*) from study_sessions where user_id = ${userId} and kind = 'pomodoro' and ended_at is not null) as focus_sessions,
        (select coalesce(sum(minutes), 0) from study_statistics where user_id = ${userId}) as minutes,
        (select count(*) from game_sessions where user_id = ${userId} and finished_at is not null) as games,
        (select coalesce(max(level), 1) from user_levels where user_id = ${userId}) as level
    ), ins as (
      insert into user_achievements (user_id, achievement_id)
      select ${userId}, a.id from achievements a, m
      where not exists (select 1 from user_achievements ua where ua.user_id = ${userId} and ua.achievement_id = a.id)
        and (case a.criteria->>'metric'
          when 'questions' then m.questions when 'simulations' then m.simulations when 'reviews' then m.reviews
          when 'streak' then m.streak when 'focus_sessions' then m.focus_sessions when 'minutes' then m.minutes
          when 'games' then m.games when 'level' then m.level else 0 end) >= (a.criteria->>'gte')::int
      returning achievement_id
    )
    select a.slug, a.name, a.xp, a.icon from achievements a join ins on ins.achievement_id = a.id`);
  const unlocked = res.rows as Array<{ slug: string; name: string; xp: number; icon: string }>;
  if (unlocked.length) {
    const total = unlocked.reduce((s, a) => s + a.xp, 0);
    await db.execute(sql`insert into xp_transactions (user_id, amount, reason, ref_type) values (${userId}, ${total}, ${'Conquistas: ' + unlocked.map((u) => u.name).join(', ')}, 'achievement')`);
    await db.execute(sql`update user_levels set xp_total = xp_total + ${total} where user_id = ${userId}`);
  }
  return unlocked;
}
