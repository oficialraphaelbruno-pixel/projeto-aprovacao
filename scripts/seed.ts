/** Seed idempotente: pode ser executado várias vezes sem duplicar dados (ON CONFLICT). */
import 'dotenv/config';
import { createHash } from 'node:crypto';
import { getScriptDb } from './lib/db';
import * as s from '../database/schema';
import { SUBJECTS, slugify } from '../database/seed/subjects';
import { QUOTES } from '../database/seed/quotes';
import { WHY_QUOTES } from '../database/seed/why-quotes';
import { GLOSSARY } from '../database/seed/glossary';
import { FORMULAS, ACHIEVEMENTS, GAMES, ERROR_CATEGORIES, INSTITUTIONS, EXAMS, AI_MODELS } from '../database/seed/reference';
import { WHO_DOES_WHAT, WHO_OPTIONS, TRUE_FALSE, AGENCY_SCENARIOS } from '../database/seed/games-content';
import { SL_CONTEST, SL_SUBJECTS, SL_GLOSSARY, SL_WHO, SL_WHO_OPTIONS, SL_TRUE_FALSE } from '../database/seed/santa-luzia';
import { EN_CONTEST, EN_UNITS, EN_VOCAB, EN_PHRASES, EN_GAPS, EN_TRUE_FALSE, EN_TRANSLATE, EN_QUOTES } from '../database/seed/ingles';
import { KO_CONTEST, KO_UNITS, KO_VOCAB, KO_PHRASES, KO_GAPS, KO_TRUE_FALSE, KO_TRANSLATE, KO_QUOTES, KO_HANGUL_QUIZ } from '../database/seed/coreano';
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

  await db.insert(s.motivationalQuotes).values([...QUOTES, ...WHY_QUOTES]).onConflictDoNothing();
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

  // Tudo o que foi semeado acima pertence à área Bancária (Banco do Brasil)
  const bbContest = (await db.execute(sql`insert into contests (slug, name, short_name, kind, organization, position, board, theme, logo, icon, sort)
    values ('banco-do-brasil', 'Banco do Brasil — Escriturário (Agente Comercial)', 'Bancário', 'bancario', 'Banco do Brasil', 'Escriturário – Agente Comercial', 'Cesgranrio',
      ${JSON.stringify({ primary: '#465eff', primaryDark: '#2a3bd1', accent: '#fcfc30', accentSoft: '#fdfd8a', navy: '#0b1660', petrol: '#2433a6', onAccent: '#0b1660', headline: 'Rumo ao Banco do Brasil', disclaimer: 'Plataforma pessoal de estudos, sem vínculo com o Banco do Brasil.' })}::jsonb, '/bb-logo.png', '/bb-logo.png', 0)
    on conflict (slug) do update set name = excluded.name returning id`)).rows[0] as { id: number };
  for (const t of ['subjects', 'exams', 'financial_glossary', 'financial_formulas', 'game_questions']) {
    await db.execute(sql`update ${sql.identifier(t)} set contest_id = ${bbContest.id} where contest_id is null`);
  }
  await seedSantaLuzia();
  await seedLanguage(ENGLISH);
  await seedLanguage(KOREAN);

  const counts = await db.execute(sql`select (select count(*) from subjects) subjects, (select count(*) from topics) topics, (select count(*) from motivational_quotes) quotes, (select count(*) from financial_glossary) glossary, (select count(*) from financial_formulas) formulas, (select count(*) from game_questions) game_questions, (select count(*) from games) games`);
  console.log('Seed concluído:', counts.rows[0]);
}

/** Área Prefeitura de Santa Luzia/MG — Analista Administrativo (Edital 01/2026, COTEC/FADENOR). Idempotente. */
async function seedSantaLuzia() {
  const c = (await db.execute(sql`insert into contests (slug, name, short_name, kind, organization, position, board, exam_date, theme, logo, icon, info, sort)
    values (${SL_CONTEST.slug}, ${SL_CONTEST.name}, ${SL_CONTEST.shortName}, ${SL_CONTEST.kind}, ${SL_CONTEST.organization}, ${SL_CONTEST.position}, ${SL_CONTEST.board}, ${SL_CONTEST.examDate}::date,
      ${JSON.stringify(SL_CONTEST.theme)}::jsonb, ${SL_CONTEST.logo}, ${SL_CONTEST.icon}, ${JSON.stringify(SL_CONTEST.info)}::jsonb, ${SL_CONTEST.sort})
    on conflict (slug) do update set name = excluded.name, theme = excluded.theme, info = excluded.info, exam_date = excluded.exam_date, logo = excluded.logo, icon = excluded.icon returning id`)).rows[0] as { id: number };
  const cid = c.id;
  for (const [i, sub] of SL_SUBJECTS.entries()) {
    const [row] = await db.insert(s.subjects).values({ slug: sub.slug, name: sub.name, block: sub.block, color: sub.color, icon: sub.icon, examQuestions: sub.examQuestions, weight: sub.weight, sort: i, contestId: cid })
      .onConflictDoUpdate({ target: s.subjects.slug, set: { name: sub.name, block: sub.block, color: sub.color, examQuestions: sub.examQuestions, weight: sub.weight, sort: i, contestId: cid } }).returning({ id: s.subjects.id });
    await db.insert(s.topics).values(sub.topics.map((t, j) => ({ subjectId: row.id, slug: slugify(t), name: t, sort: j })))
      .onConflictDoUpdate({ target: [s.topics.subjectId, s.topics.slug], set: { name: sql`excluded.name`, sort: sql`excluded.sort` } });
  }
  const subjRows = await db.select({ id: s.subjects.id, slug: s.subjects.slug }).from(s.subjects);
  const sid = (slug: string) => subjRows.find((r) => r.slug === slug)!.id;
  // Instituições e prova
  await db.insert(s.institutions).values([{ acronym: 'PMSL', name: 'Prefeitura Municipal de Santa Luzia/MG', kind: 'municipality', website: null }, { acronym: 'COTEC', name: 'COTEC/FADENOR', kind: 'board', website: 'https://cotec.fadenor.com.br' }]).onConflictDoNothing();
  const inst = await db.select().from(s.institutions);
  const [ex] = await db.insert(s.exams).values({ slug: 'santa-luzia-2027-analista-administrativo', institutionId: inst.find((i) => i.acronym === 'PMSL')!.id, boardId: inst.find((i) => i.acronym === 'COTEC')!.id, name: 'Prefeitura de Santa Luzia/MG 2027 — Analista Administrativo', year: 2027, status: 'open', contestId: cid, notes: 'Edital 01/2026 · prova em 14/03/2027' })
    .onConflictDoUpdate({ target: s.exams.slug, set: { contestId: cid, status: 'open' } }).returning({ id: s.exams.id });
  const hasPos = await db.execute(sql`select 1 from exam_positions where exam_id = ${ex.id}`);
  if (!hasPos.rows.length) await db.insert(s.examPositions).values({ examId: ex.id, name: 'Analista Administrativo', vacancies: '24', salary: '3809.85', workload: '40h' });
  const hasNotice = await db.execute(sql`select 1 from exam_notices where exam_id = ${ex.id}`);
  if (!hasNotice.rows.length) await db.insert(s.examNotices).values([
    { examId: ex.id, kind: 'edital', title: 'Edital 01/2026 (conforme 1ª Retificação) e anexos', url: 'https://cotec.fadenor.com.br/informacoes/36/', publishedAt: '2026-09-30' },
    { examId: ex.id, kind: 'retificacao', title: '1ª Retificação — data de resposta a recursos contra o edital', url: 'https://cotec.fadenor.com.br/informacoes/36/', publishedAt: '2026-11-11' },
  ]);
  // Glossário de Administração Pública
  await db.insert(s.financialGlossary).values(SL_GLOSSARY.map((g) => ({ term: g.term, acronym: g.acronym ?? null, definition: g.definition, category: g.category, subjectId: sid(g.subject), contestId: cid, source: 'Projeto Aprovação' })))
    .onConflictDoUpdate({ target: s.financialGlossary.term, set: { definition: sql`excluded.definition`, category: sql`excluded.category`, acronym: sql`excluded.acronym`, contestId: cid } });
  // Fórmulas de matemática financeira aplicada (constam no programa de Analista Administrativo)
  const mfSlugs = ['juros-simples', 'montante-simples', 'montante-composto', 'juros-compostos', 'taxa-equivalente', 'taxa-proporcional', 'taxa-real', 'desconto-comercial-simples', 'desconto-racional-simples', 'desconto-racional-composto', 'porcentagem'];
  await db.insert(s.financialFormulas).values(FORMULAS.filter((f) => mfSlugs.includes(f.slug)).map((f) => ({ ...f, slug: `sl-${f.slug}`, subjectId: sid('sl-conhecimentos-especificos'), contestId: cid })))
    .onConflictDoUpdate({ target: s.financialFormulas.slug, set: { latex: sql`excluded.latex`, description: sql`excluded.description`, contestId: cid } });
  // Conteúdo dos jogos (sem IA)
  const ce = sid('sl-conhecimentos-especificos'); const lg = sid('sl-legislacao-geral');
  const acr = SL_GLOSSARY.filter((g) => g.acronym); const terms = SL_GLOSSARY.map((g) => g.term);
  const gq: Array<typeof s.gameQuestions.$inferInsert> = [];
  acr.forEach((g, i) => gq.push({ gameSlug: 'desafio-das-siglas', prompt: `O que significa a sigla ${g.acronym}?`, answer: g.term, options: shuffle([g.term, ...pickDistractors(acr.map((a) => a.term), g.term, 3, i + 7)], i), explanation: g.definition, subjectId: sid(g.subject), contestId: cid, source: 'glossary', difficulty: 1, contentHash: h(`sl:siglas:${g.term}`) }));
  SL_GLOSSARY.forEach((g, i) => gq.push({ gameSlug: 'complete-o-conceito', prompt: g.definition, answer: g.term, options: shuffle([g.term, ...pickDistractors(terms, g.term, 3, i + 3)], i + 1), explanation: g.acronym ? `${g.term} (${g.acronym})` : g.term, subjectId: sid(g.subject), contestId: cid, source: 'glossary', difficulty: 2, contentHash: h(`sl:complete:${g.term}`) }));
  SL_WHO.forEach((w, i) => gq.push({ gameSlug: 'quem-faz-o-que', prompt: w.prompt, answer: w.answer, options: shuffle([w.answer, ...pickDistractors(SL_WHO_OPTIONS, w.answer, 3, i + 11)], i), explanation: w.explanation, subjectId: ce, contestId: cid, source: 'manual', difficulty: 2, contentHash: h(`sl:quem:${w.prompt}`) }));
  SL_TRUE_FALSE.forEach((t) => gq.push({ gameSlug: t.trap ? 'caca-a-pegadinha' : 'verdadeiro-ou-falso', prompt: t.statement, answer: t.answer ? 'Verdadeiro' : 'Falso', options: ['Verdadeiro', 'Falso'], explanation: t.explanation, subjectId: /Constitui|art\.|Municíp|estabilidade|Lei Orgânica/i.test(t.statement) ? lg : ce, contestId: cid, source: 'manual', difficulty: t.trap ? 3 : 2, contentHash: h(`sl:vf:${t.statement}`) }));
  SL_TRUE_FALSE.filter((t) => t.trap).forEach((t) => gq.push({ gameSlug: 'verdadeiro-ou-falso', prompt: t.statement, answer: 'Falso', options: ['Verdadeiro', 'Falso'], explanation: t.explanation, subjectId: ce, contestId: cid, source: 'manual', difficulty: 3, contentHash: h(`sl:vf2:${t.statement}`) }));
  const slFormulas = FORMULAS.filter((f) => mfSlugs.includes(f.slug));
  slFormulas.forEach((f, i) => gq.push({ gameSlug: 'duelo-de-formulas', prompt: `Qual é a fórmula de: ${f.name}?`, answer: f.latex, options: shuffle([f.latex, ...pickDistractors(slFormulas.map((x) => x.latex), f.latex, 3, i + 5)], i), explanation: f.description, subjectId: ce, contestId: cid, source: 'formula', difficulty: 2, contentHash: h(`sl:formula:${f.slug}`) }));
  await db.insert(s.gameQuestions).values(gq).onConflictDoUpdate({ target: s.gameQuestions.contentHash, set: { options: sql`excluded.options`, explanation: sql`excluded.explanation`, answer: sql`excluded.answer`, contestId: cid } });
}

/** Definição de um idioma (conteúdo original). `key` prefixa os hashes dos exercícios (não mude depois de publicado). */
interface LangDef {
  key: string; langName: string;
  contest: typeof EN_CONTEST;
  units: typeof EN_UNITS;
  vocab: Array<{ term: string; pt: string; category: string; example: string; unit: string }>;
  phrases: Array<{ en: string; pt: string; unit: string; level: number; rom?: string }>;
  gaps: Array<{ sentence: string; answer: string; options: string[]; explanation: string; unit: string }>;
  tf: Array<{ statement: string; answer: boolean; explanation: string; trap?: boolean }>;
  translate: Array<{ pt: string; en: string; wrong: string[]; explanation: string }>;
  quotes: Array<{ text: string; theme: string }>;
  grammarUnit: string;
  extraQuiz?: Array<{ gameSlug: string; prompt: string; answer: string; options: string[]; explanation: string; unit: string; difficulty: number }>;
}

/** Área de idioma (isolada dos concursos): unidades/lições, vocabulário, frases e exercícios. Idempotente. */
async function seedLanguage(L: LangDef) {
  const C = L.contest;
  const c = (await db.execute(sql`insert into contests (slug, name, short_name, kind, organization, position, board, exam_date, theme, logo, icon, info, sort)
    values (${C.slug}, ${C.name}, ${C.shortName}, ${C.kind}, ${C.organization}, ${C.position}, ${C.board}, ${C.examDate}::date, ${JSON.stringify(C.theme)}::jsonb, ${C.logo}, ${C.icon}, ${JSON.stringify(C.info)}::jsonb, ${C.sort})
    on conflict (slug) do update set name = excluded.name, short_name = excluded.short_name, theme = excluded.theme, info = excluded.info, logo = excluded.logo, icon = excluded.icon, sort = excluded.sort returning id`)).rows[0] as { id: number };
  const cid = c.id;
  for (const [i, u] of L.units.entries()) {
    const [row] = await db.insert(s.subjects).values({ slug: u.slug, name: u.name, block: u.block, color: u.color, icon: u.icon, examQuestions: null, weight: 1, sort: i, contestId: cid })
      .onConflictDoUpdate({ target: s.subjects.slug, set: { name: u.name, block: u.block, color: u.color, icon: u.icon, sort: i, contestId: cid } }).returning({ id: s.subjects.id });
    await db.insert(s.topics).values(u.lessons.map((l, j) => ({ subjectId: row.id, slug: slugify(l.name), name: l.name, sort: j, lesson: l.lesson })))
      .onConflictDoUpdate({ target: [s.topics.subjectId, s.topics.slug], set: { name: sql`excluded.name`, sort: sql`excluded.sort`, lesson: sql`excluded.lesson` } });
  }
  const subjRows = await db.select({ id: s.subjects.id, slug: s.subjects.slug }).from(s.subjects);
  const sid = (slug: string) => subjRows.find((r) => r.slug === slug)!.id;
  // Vocabulário (tabela de glossário, escopada pela área). Não sobrescreve termos de outras áreas.
  await db.insert(s.financialGlossary).values(L.vocab.map((v) => ({ term: v.term, acronym: null, definition: v.pt, category: v.category, example: v.example, subjectId: sid(v.unit), contestId: cid, source: 'Projeto Aprovação' })))
    .onConflictDoNothing();
  await db.execute(sql`update financial_glossary g set definition = v.pt, category = v.category, example = v.example
    from jsonb_to_recordset(${JSON.stringify(L.vocab)}::jsonb) as v(term text, pt text, category text, example text) where g.term = v.term and g.contest_id = ${cid}`);
  await db.insert(s.motivationalQuotes).values(L.quotes).onConflictDoUpdate({ target: s.motivationalQuotes.text, set: { theme: sql`excluded.theme` } });
  // Exercícios dos jogos (sem IA)
  const k = L.key; const gq: Array<typeof s.gameQuestions.$inferInsert> = [];
  const byCat = (cat: string) => L.vocab.filter((v) => v.category === cat);
  L.vocab.forEach((v, i) => {
    const pool = byCat(v.category).length >= 4 ? byCat(v.category) : L.vocab;
    gq.push({ gameSlug: 'desafio-das-siglas', prompt: `O que significa **${v.term}**?\n\n_${v.example}_`, answer: v.pt, options: shuffle([v.pt, ...pickDistractors(pool.map((p) => p.pt), v.pt, 3, i + 7)], i), explanation: `${v.term} = ${v.pt}. Exemplo: ${v.example}`, subjectId: sid(v.unit), contestId: cid, source: 'glossary', difficulty: 1, contentHash: h(`${k}:vocab:${v.term}`) });
    gq.push({ gameSlug: 'quem-faz-o-que', prompt: `Como se diz **“${v.pt}”** em ${L.langName}?`, answer: v.term, options: shuffle([v.term, ...pickDistractors(pool.map((p) => p.term), v.term, 3, i + 13)], i + 2), explanation: `${v.term} — ${v.example}`, subjectId: sid(v.unit), contestId: cid, source: 'glossary', difficulty: 1, contentHash: h(`${k}:vocab-rev:${v.term}`) });
  });
  L.translate.forEach((t, i) => gq.push({ gameSlug: 'quem-faz-o-que', prompt: `Como se diz em ${L.langName}: **“${t.pt}”**`, answer: t.en, options: shuffle([t.en, ...t.wrong], i + 3), explanation: t.explanation, subjectId: sid(L.grammarUnit), contestId: cid, source: 'manual', difficulty: 2, contentHash: h(`${k}:translate:${t.pt}`) }));
  L.gaps.forEach((g, i) => gq.push({ gameSlug: 'complete-o-conceito', prompt: `Complete: **${g.sentence}**`, answer: g.answer, options: shuffle(g.options, i + 5), explanation: g.explanation, subjectId: sid(g.unit), contestId: cid, source: 'manual', difficulty: 2, contentHash: h(`${k}:gap:${g.sentence}`) }));
  L.tf.forEach((t) => gq.push({ gameSlug: t.trap ? 'caca-a-pegadinha' : 'verdadeiro-ou-falso', prompt: t.statement, answer: t.answer ? 'Verdadeiro' : 'Falso', options: ['Verdadeiro', 'Falso'], explanation: t.explanation, subjectId: sid(L.grammarUnit), contestId: cid, source: 'manual', difficulty: t.trap ? 3 : 2, contentHash: h(`${k}:vf:${t.statement}`) }));
  L.tf.filter((t) => t.trap).forEach((t) => gq.push({ gameSlug: 'verdadeiro-ou-falso', prompt: t.statement, answer: t.answer ? 'Verdadeiro' : 'Falso', options: ['Verdadeiro', 'Falso'], explanation: t.explanation, subjectId: sid(L.grammarUnit), contestId: cid, source: 'manual', difficulty: 3, contentHash: h(`${k}:vf2:${t.statement}`) }));
  (L.extraQuiz ?? []).forEach((q, i) => gq.push({ gameSlug: q.gameSlug, prompt: q.prompt, answer: q.answer, options: shuffle(q.options, i + 11), explanation: q.explanation, subjectId: sid(q.unit), contestId: cid, source: 'manual', difficulty: q.difficulty, contentHash: h(`${k}:extra:${q.gameSlug}:${q.prompt}`) }));
  // Frases: pool único usado por Fale a Frase, Monte a Frase e Ouça e Escreva (explanation = romanização, quando houver)
  L.phrases.forEach((p) => gq.push({ gameSlug: 'frase-en', prompt: p.pt, answer: p.en, options: null, explanation: p.rom ?? null, subjectId: sid(p.unit), contestId: cid, source: 'manual', difficulty: p.level, contentHash: h(`${k}:frase:${p.en}`) }));
  await db.insert(s.gameQuestions).values(gq).onConflictDoUpdate({ target: s.gameQuestions.contentHash, set: { prompt: sql`excluded.prompt`, options: sql`excluded.options`, explanation: sql`excluded.explanation`, answer: sql`excluded.answer`, difficulty: sql`excluded.difficulty`, contestId: cid } });
}

const EN_SPECIFIC_QUOTES = new Set(['O inglês que você estuda hoje é a viagem que você faz amanhã sem depender de ninguém.', 'Quem fala espanhol já provou que consegue aprender outra língua. O inglês é o próximo.']);
const ENGLISH: LangDef = {
  key: 'en', langName: 'inglês', contest: EN_CONTEST, units: EN_UNITS, vocab: EN_VOCAB, phrases: EN_PHRASES, gaps: EN_GAPS, tf: EN_TRUE_FALSE, translate: EN_TRANSLATE,
  quotes: EN_QUOTES.map((text) => ({ text, theme: EN_SPECIFIC_QUOTES.has(text) ? 'idioma:ingles' : 'idiomas' })), grammarUnit: 'en-gramatica',
};
const KOREAN: LangDef = {
  key: 'ko', langName: 'coreano', contest: KO_CONTEST as unknown as typeof EN_CONTEST, units: KO_UNITS as unknown as typeof EN_UNITS, vocab: KO_VOCAB, phrases: KO_PHRASES, gaps: KO_GAPS, tf: KO_TRUE_FALSE, translate: KO_TRANSLATE,
  quotes: KO_QUOTES.map((text) => ({ text, theme: 'idioma:coreano' })), grammarUnit: 'ko-gramatica', extraQuiz: KO_HANGUL_QUIZ,
};

main().catch((e) => { console.error(e); process.exit(1); });
