/** Seed idempotente: pode ser executado várias vezes sem duplicar dados (ON CONFLICT). */
import 'dotenv/config';
import { createHash } from 'node:crypto';
import { getScriptDb } from './lib/db';
import * as s from '../database/schema';
import { SUBJECTS, slugify } from '../database/seed/subjects';
import { QUOTES } from '../database/seed/quotes';
import { GLOSSARY } from '../database/seed/glossary';
import { FORMULAS, ACHIEVEMENTS, GAMES, ERROR_CATEGORIES, INSTITUTIONS, EXAMS, AI_MODELS } from '../database/seed/reference';
import { WHO_DOES_WHAT, WHO_OPTIONS, TRUE_FALSE, AGENCY_SCENARIOS } from '../database/seed/games-content';
import { sql } from 'drizzle-orm';

const db = getScriptDb();
const h = (v: string) => createHash('sha256').update(v).digest('hex').slice(0, 40);
const shuffle = <T,>(a: T[], seed: number) => { const r = [...a]; let x = seed; for (let i = r.length - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor((x / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const pickDistractors = (pool: string[], correct: string, n: number, seed: number) => shuffle(pool.filter((p) => p !== correct), seed).slice(0, n);

async function main() {
  // Disciplinas e tópicos
  for (const [i, sub] of SUBJECTS.entries()) {
    const [row] = await db.insert(s.subjects).values({ slug: sub.slug, name: sub.name, block: sub.block, color: sub.color, icon: sub.icon, examQuestions: sub.examQuestions, weight: sub.weight, sort: i })
      .onConflictDoUpdate({ target: s.subjects.slug, set: { name: sub.name, block: sub.block, color: sub.color, icon: sub.icon, examQuestions: sub.examQuestions, weight: sub.weight, sort: i } })
      .returning({ id: s.subjects.id });
    await db.insert(s.topics).values(sub.topics.map((t, j) => ({ subjectId: row.id, slug: slugify(t), name: t, sort: j })))
      .onConflictDoUpdate({ target: [s.topics.subjectId, s.topics.slug], set: { name: sql`excluded.name`, sort: sql`excluded.sort` } });
  }
  const subjectRows = await db.select({ id: s.subjects.id, slug: s.subjects.slug }).from(s.subjects);
  const subjectId = (slug: string) => subjectRows.find((r) => r.slug === slug)!.id;

  await db.insert(s.motivationalQuotes).values(QUOTES).onConflictDoNothing();
  await db.insert(s.financialGlossary).values(GLOSSARY.map((g) => ({ term: g.term, acronym: g.acronym ?? null, definition: g.definition, category: g.category, subjectId: subjectId(g.subject), example: g.example ?? null, source: 'Projeto Aprovação' })))
    .onConflictDoUpdate({ target: s.financialGlossary.term, set: { definition: sql`excluded.definition`, category: sql`excluded.category`, acronym: sql`excluded.acronym` } });
  const mf = subjectId('matematica-financeira'); const mat = subjectId('matematica');
  await db.insert(s.financialFormulas).values(FORMULAS.map((f) => ({ ...f, subjectId: ['Matemática básica', 'Progressões', 'Combinatória', 'Probabilidade'].includes(f.category) ? mat : mf })))
    .onConflictDoUpdate({ target: s.financialFormulas.slug, set: { latex: sql`excluded.latex`, description: sql`excluded.description`, variables: sql`excluded.variables`, example: sql`excluded.example` } });
  await db.insert(s.achievements).values(ACHIEVEMENTS).onConflictDoUpdate({ target: s.achievements.slug, set: { name: sql`excluded.name`, description: sql`excluded.description`, xp: sql`excluded.xp`, criteria: sql`excluded.criteria`, icon: sql`excluded.icon` } });
  await db.insert(s.games).values(GAMES.map((g, i) => ({ ...g, sort: i }))).onConflictDoUpdate({ target: s.games.slug, set: { name: sql`excluded.name`, description: sql`excluded.description`, mechanic: sql`excluded.mechanic`, sort: sql`excluded.sort` } });
  await db.insert(s.errorCategories).values(ERROR_CATEGORIES).onConflictDoNothing();
  await db.insert(s.institutions).values(INSTITUTIONS).onConflictDoNothing();
  await db.insert(s.aiModels).values(AI_MODELS).onConflictDoNothing();
  await db.insert(s.aiSettings).values({ id: 1 }).onConflictDoNothing();
  await db.insert(s.systemSettings).values([
    { key: 'limits.cloudflare', value: { requestsPerDay: 100000, cpuMsPerRequest: 10, note: 'Workers Free — conferir developers.cloudflare.com/workers/platform/limits' } },
    { key: 'limits.neon', value: { storageBytes: 536870912, computeHoursMonth: 100, note: 'Neon Free — conferir neon.com/pricing (valores do plano podem mudar)' } },
  ]).onConflictDoNothing();

  // Concursos de referência
  const inst = await db.select().from(s.institutions);
  const instId = (a: string | null) => (a ? inst.find((i) => i.acronym === a)!.id : null);
  for (const e of EXAMS) {
    const [row] = await db.insert(s.exams).values({ slug: e.slug, institutionId: instId(e.institution)!, boardId: instId(e.board), name: e.name, year: e.year, status: (e as { status?: string }).status ?? 'past' })
      .onConflictDoUpdate({ target: s.exams.slug, set: { name: e.name } }).returning({ id: s.exams.id });
    const existing = await db.select({ name: s.examPositions.name }).from(s.examPositions).where(sql`${s.examPositions.examId} = ${row.id}`);
    const missing = e.positions.filter((p) => !existing.some((x) => x.name === p));
    if (missing.length) await db.insert(s.examPositions).values(missing.map((name) => ({ examId: row.id, name })));
  }

  // Conteúdo dos jogos derivado do glossário/fórmulas (sem IA)
  const cb = subjectId('conhecimentos-bancarios');
  const acr = GLOSSARY.filter((g) => g.acronym);
  const terms = GLOSSARY.map((g) => g.term);
  const gq: Array<typeof s.gameQuestions.$inferInsert> = [];
  acr.forEach((g, i) => gq.push({ gameSlug: 'desafio-das-siglas', prompt: `O que significa a sigla ${g.acronym}?`, answer: g.term, options: shuffle([g.term, ...pickDistractors(acr.map((a) => a.term), g.term, 3, i + 7)], i), explanation: g.definition, subjectId: subjectId(g.subject), source: 'glossary', difficulty: 1, contentHash: h(`siglas:${g.term}`) }));
  GLOSSARY.forEach((g, i) => {
    const masked = g.definition;
    gq.push({ gameSlug: 'complete-o-conceito', prompt: masked, answer: g.term, options: shuffle([g.term, ...pickDistractors(terms, g.term, 3, i + 3)], i + 1), explanation: g.acronym ? `${g.term} (${g.acronym})` : g.term, subjectId: subjectId(g.subject), source: 'glossary', difficulty: 2, contentHash: h(`complete:${g.term}`) });
  });
  WHO_DOES_WHAT.forEach((w, i) => gq.push({ gameSlug: 'quem-faz-o-que', prompt: w.prompt, answer: w.answer, options: shuffle([w.answer, ...pickDistractors(WHO_OPTIONS, w.answer, 3, i + 11)], i), explanation: w.explanation, subjectId: cb, source: 'manual', difficulty: 2, contentHash: h(`quem:${w.prompt}`) }));
  TRUE_FALSE.forEach((t) => gq.push({ gameSlug: t.trap ? 'caca-a-pegadinha' : 'verdadeiro-ou-falso', prompt: t.statement, answer: t.answer ? 'Verdadeiro' : 'Falso', options: ['Verdadeiro', 'Falso'], explanation: t.explanation, subjectId: cb, source: 'manual', difficulty: t.trap ? 3 : 2, contentHash: h(`vf:${t.statement}`) }));
  // Pegadinhas também alimentam o V/F geral
  TRUE_FALSE.filter((t) => t.trap).forEach((t) => gq.push({ gameSlug: 'verdadeiro-ou-falso', prompt: t.statement, answer: 'Falso', options: ['Verdadeiro', 'Falso'], explanation: t.explanation, subjectId: cb, source: 'manual', difficulty: 3, contentHash: h(`vf2:${t.statement}`) }));
  FORMULAS.forEach((f, i) => gq.push({ gameSlug: 'duelo-de-formulas', prompt: `Qual é a fórmula de: ${f.name}?`, answer: f.latex, options: shuffle([f.latex, ...pickDistractors(FORMULAS.map((x) => x.latex), f.latex, 3, i + 5)], i), explanation: f.description, subjectId: mf, source: 'formula', difficulty: 2, contentHash: h(`formula:${f.slug}`) }));
  AGENCY_SCENARIOS.forEach((a, i) => gq.push({ gameSlug: 'simulador-de-agencia', prompt: a.prompt, answer: a.answer, options: shuffle(a.options, i + 2), explanation: a.explanation, subjectId: cb, source: 'manual', difficulty: 2, contentHash: h(`agencia:${a.prompt}`) }));
  for (let i = 0; i < gq.length; i += 100) {
    await db.insert(s.gameQuestions).values(gq.slice(i, i + 100)).onConflictDoUpdate({ target: s.gameQuestions.contentHash, set: { options: sql`excluded.options`, explanation: sql`excluded.explanation`, answer: sql`excluded.answer` } });
  }

  const counts = await db.execute(sql`select (select count(*) from subjects) subjects, (select count(*) from topics) topics, (select count(*) from motivational_quotes) quotes, (select count(*) from financial_glossary) glossary, (select count(*) from financial_formulas) formulas, (select count(*) from game_questions) game_questions, (select count(*) from games) games`);
  console.log('Seed concluído:', counts.rows[0]);
}

main().catch((e) => { console.error(e); process.exit(1); });
