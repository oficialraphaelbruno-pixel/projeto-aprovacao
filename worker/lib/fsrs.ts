/** Repetição espaçada com FSRS (ts-fsrs). 100% algorítmico — nenhuma chamada de IA. */
import { fsrs, generatorParameters, type Card, type Grade } from 'ts-fsrs';

export interface FsrsRow {
  due: Date | string; stability: number; difficulty: number; elapsedDays: number; scheduledDays: number;
  learningSteps: number; reps: number; lapses: number; state: number; lastReview: Date | string | null;
}
export const RATING_LABELS = { 1: 'Esqueci', 2: 'Difícil', 3: 'Bom', 4: 'Fácil' } as const;

const schedulers = new Map<number, ReturnType<typeof fsrs>>();
function scheduler(retention: number) {
  const key = Math.round(retention * 100);
  let s = schedulers.get(key);
  if (!s) { s = fsrs(generatorParameters({ request_retention: key / 100, enable_fuzz: true, maximum_interval: 365 })); schedulers.set(key, s); }
  return s;
}

export function toCard(r: FsrsRow): Card {
  return {
    due: new Date(r.due), stability: r.stability, difficulty: r.difficulty, elapsed_days: r.elapsedDays,
    scheduled_days: r.scheduledDays, learning_steps: r.learningSteps, reps: r.reps, lapses: r.lapses,
    state: r.state, last_review: r.lastReview ? new Date(r.lastReview) : undefined,
  } as Card;
}

export function fromCard(c: Card) {
  return {
    due: c.due, stability: c.stability, difficulty: c.difficulty, elapsedDays: c.elapsed_days, scheduledDays: c.scheduled_days,
    learningSteps: c.learning_steps, reps: c.reps, lapses: c.lapses, state: c.state as number, lastReview: c.last_review ?? null,
  };
}

/** Calcula a próxima revisão. rating: 1 Esqueci | 2 Difícil | 3 Bom | 4 Fácil */
export function review(row: FsrsRow, rating: 1 | 2 | 3 | 4, now = new Date(), retention = 0.9) {
  const { card } = scheduler(retention).next(toCard(row), now, rating as Grade);
  return fromCard(card);
}

/** Pré-visualiza os intervalos de cada botão (para exibir "10 min / 1 d / 4 d" na interface). */
export function preview(row: FsrsRow, now = new Date(), retention = 0.9) {
  const s = scheduler(retention);
  const out: Record<number, number> = {};
  for (const g of [1, 2, 3, 4] as const) out[g] = s.next(toCard(row), now, g as Grade).card.due.getTime() - now.getTime();
  return out;
}

/** Retenção estimada atual (curva de esquecimento do FSRS-5): R = (1 + F·t/S)^C */
export function retrievability(row: FsrsRow, now = new Date()) {
  if (!row.lastReview || row.stability <= 0) return null;
  const t = (now.getTime() - new Date(row.lastReview).getTime()) / 86_400_000;
  const DECAY = -0.5; const FACTOR = 19 / 81;
  return Math.pow(1 + (FACTOR * t) / row.stability, DECAY);
}
