/**
 * Ferramentas do Mentor IA (function calling). Cada ferramenta executa uma ação REAL no backend,
 * sempre no escopo do usuário autenticado, com validação Zod e registro em ai_tool_executions.
 */
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import type { Db } from './db';
import type { CallCtx, FunctionTool } from './openai';
import { searchMaterials, toReferences } from './rag';
import * as svc from './services';
import * as gen from './generate';


interface ToolDef { tool: FunctionTool; args: z.ZodType; run: (a: never, env: ToolEnv) => Promise<unknown> }
export interface ToolEnv { db: Db; ctx: CallCtx; userId: string; cid: number }

const obj = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const def = <A extends z.ZodType>(name: string, description: string, properties: Record<string, unknown>, args: A, run: (a: z.infer<A>, env: ToolEnv) => Promise<unknown>): ToolDef =>
  ({ tool: { type: 'function', name, description, parameters: obj(properties), strict: true }, args, run: run as ToolDef['run'] });

/** Ferramentas montadas para o concurso ativo: as disciplinas aceitas são apenas as desse concurso (áreas isoladas). */
export function buildTools(SUBJECT_SLUGS: readonly [string, ...string[]]): ToolDef[] {
const subjectEnum = { type: ['string', 'null'], enum: [...SUBJECT_SLUGS, null], description: 'Slug da disciplina, ou null' };
const subj = z.enum(SUBJECT_SLUGS).nullable();
return [
  def('searchStudyMaterials', 'Busca trechos relevantes nas apostilas e materiais importados (busca híbrida textual + vetorial).', { query: { type: 'string' }, subject: subjectEnum },
    z.object({ query: z.string().min(2).max(300), subject: subj }),
    async (a, e) => { const p = await searchMaterials(e.db, a.query, { contestId: e.cid, subjectSlug: a.subject ?? undefined, limit: 6, ctx: e.ctx }); return { passages: p.map((x, i) => ({ n: i + 1, fonte: x.title, paginas: `${x.pageStart}-${x.pageEnd}`, texto: x.content.slice(0, 1200) })), references: toReferences(p) }; }),
  def('getStudentPerformance', 'Desempenho do aluno por disciplina, totais, últimos simulados e erros em aberto.', {}, z.object({}), async (_a, e) => svc.getPerformance(e.db, e.userId, e.cid)),
  def('getWeakTopics', 'Tópicos com menor taxa de acerto e disciplinas ainda não praticadas.', {}, z.object({}), async (_a, e) => svc.getWeakTopics(e.db, e.userId, e.cid)),
  def('getPendingReviews', 'Flashcards e itens de revisão vencidos/atrasados e erros em aberto.', {}, z.object({}), async (_a, e) => svc.getPendingReviews(e.db, e.userId, e.cid)),
  def('getStudyStatistics', 'Estatísticas de estudo dos últimos N dias (minutos, questões, acertos, flashcards, XP, sequência) e índice de preparação.', { days: { type: 'integer', description: '7 a 90' } },
    z.object({ days: z.number().int().min(7).max(90) }), async (a, e) => ({ ...(await svc.getStudyStatistics(e.db, e.userId, a.days)), readiness: await svc.readinessIndex(e.db, e.userId, e.cid) })),
  def('generateFlashcards', 'Gera flashcards a partir dos materiais e SALVA um novo baralho na área de revisão do aluno.', { topic: { type: 'string' }, subject: subjectEnum, count: { type: 'integer', description: '3 a 40' } },
    z.object({ topic: z.string().min(2).max(200), subject: subj, count: z.number().int().min(3).max(40) }),
    async (a, e) => gen.generateFlashcards(e.db, e.ctx, e.userId, { topic: a.topic, subjectSlug: a.subject ?? undefined, count: a.count })),
  def('generateQuestions', 'Gera questões INÉDITAS (marcadas como IA) e salva no banco de questões.', { topic: { type: 'string' }, subject: { type: 'string', enum: [...SUBJECT_SLUGS] }, count: { type: 'integer', description: '1 a 15' }, difficulty: { type: 'integer', description: '1 a 5' } },
    z.object({ topic: z.string().min(2).max(200), subject: z.enum(SUBJECT_SLUGS), count: z.number().int().min(1).max(15), difficulty: z.number().int().min(1).max(5) }),
    async (a, e) => gen.generateQuestions(e.db, e.ctx, e.userId, { topic: a.topic, subjectSlug: a.subject, count: a.count, difficulty: a.difficulty })),
  def('createSimulation', 'Cria um simulado REAL. source: errors (questões que mais erra), adaptive (pontos fracos), random, bb_distribution (proporção do edital BB).', {
    source: { type: 'string', enum: ['errors', 'adaptive', 'random', 'bb_distribution'] }, count: { type: 'integer', description: '5 a 70' }, subjects: { type: 'array', items: { type: 'string', enum: [...SUBJECT_SLUGS] } },
    durationMinutes: { type: ['integer', 'null'] }, onlyOfficial: { type: 'boolean' } },
    z.object({ source: z.enum(['errors', 'adaptive', 'random', 'bb_distribution']), count: z.number().int().min(5).max(70), subjects: z.array(z.enum(SUBJECT_SLUGS)).max(12), durationMinutes: z.number().int().min(5).max(300).nullable(), onlyOfficial: z.boolean() }),
    async (a, e) => { const s = await svc.createSimulation(e.db, e.userId, { contestId: e.cid, source: a.source, count: a.count, subjectSlugs: a.subjects, durationMinutes: a.durationMinutes ?? undefined, origins: a.onlyOfficial ? ['official'] : undefined, createdBy: 'ai' }); return { ...s, link: `/simulados/${s.id}` }; }),
  def('createStudySession', 'Monta e salva uma sessão de estudo personalizada para os minutos disponíveis hoje.', { minutes: { type: 'integer' } },
    z.object({ minutes: z.number().int().min(10).max(300) }), async (a, e) => svc.buildStudySession(e.db, e.userId, e.cid, a.minutes, 'ai')),
  def('createStudyPlan', 'Cria plano e ciclo de estudos semanal com base no edital e no desempenho.', { weeklyHours: { type: 'number' }, examDate: { type: ['string', 'null'], description: 'AAAA-MM-DD ou null' } },
    z.object({ weeklyHours: z.number().min(1).max(80), examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() }),
    async (a, e) => svc.createStudyPlan(e.db, e.userId, { contestId: e.cid, weeklyHours: a.weeklyHours, examDate: a.examDate, createdBy: 'ai' })),
  def('explainQuestion', 'Explica a resolução de uma questão do banco (id).', { questionId: { type: 'integer' } }, z.object({ questionId: z.number().int().positive() }),
    async (a, e) => gen.explainQuestion(e.db, e.ctx, e.userId, a.questionId)),
  def('addToErrorNotebook', 'Adiciona uma questão ao caderno de erros, com categoria opcional.', { questionId: { type: 'integer' }, category: { type: ['string', 'null'], enum: ['conteudo', 'interpretacao', 'pegadinha', 'calculo', 'atencao', 'chute', null] }, note: { type: ['string', 'null'] } },
    z.object({ questionId: z.number().int().positive(), category: z.enum(['conteudo', 'interpretacao', 'pegadinha', 'calculo', 'atencao', 'chute']).nullable(), note: z.string().max(1000).nullable() }),
    async (a, e) => { await svc.addToErrorNotebook(e.db, e.userId, a.questionId, a.category ?? undefined, a.note ?? undefined); return { ok: true }; }),
  def('scheduleReview', 'Agenda revisão espaçada de uma questão, fórmula, termo do glossário ou tópico.', { itemType: { type: 'string', enum: ['question', 'formula', 'glossary', 'topic'] }, itemId: { type: 'integer' }, inDays: { type: 'integer' } },
    z.object({ itemType: z.enum(['question', 'formula', 'glossary', 'topic']), itemId: z.number().int().positive(), inDays: z.number().int().min(0).max(60) }),
    async (a, e) => { await svc.scheduleReview(e.db, e.userId, a.itemType, a.itemId, a.inDays); return { ok: true }; }),
  def('generateMindMap', 'Gera e salva um mapa mental do tema.', { topic: { type: 'string' }, subject: subjectEnum }, z.object({ topic: z.string().min(2).max(200), subject: subj }),
    async (a, e) => gen.generateMindMap(e.db, e.ctx, e.userId, { topic: a.topic, subjectSlug: a.subject ?? undefined })),
  def('generateSummary', 'Gera e salva um resumo estratégico do tema com referências.', { topic: { type: 'string' }, subject: subjectEnum }, z.object({ topic: z.string().min(2).max(200), subject: subj }),
    async (a, e) => gen.generateSummary(e.db, e.ctx, e.userId, { topic: a.topic, subjectSlug: a.subject ?? undefined })),
  def('searchFinancialGlossary', 'Busca termos no glossário do concurso ativo.', { query: { type: 'string' } }, z.object({ query: z.string().min(1).max(100) }),
    async (a, e) => (await e.db.execute(sql`select id, term, acronym, definition, category from financial_glossary where contest_id = ${e.cid} and (term ilike ${'%' + a.query + '%'} or acronym ilike ${a.query} or definition ilike ${'%' + a.query + '%'}) limit 8`)).rows),
  def('getOfficialExamQuestions', 'Lista questões OFICIAIS importadas (provas anteriores) por disciplina/ano.', { subject: subjectEnum, year: { type: ['integer', 'null'] }, limit: { type: 'integer' } },
    z.object({ subject: subj, year: z.number().int().nullable(), limit: z.number().int().min(1).max(20) }),
    async (a, e) => {
      const rows = (await e.db.execute(sql`select q.id, left(q.statement, 300) statement, p.title prova, p.year from questions q join subjects s on s.id = q.subject_id left join exam_papers p on p.id = q.exam_paper_id
        where q.origin = 'official' and q.status <> 'draft' and s.contest_id = ${e.cid} ${a.subject ? sql`and s.slug = ${a.subject}` : sql``} ${a.year ? sql`and p.year = ${a.year}` : sql``} order by p.year desc nulls last, q.number_in_paper limit ${a.limit}`)).rows;
      return rows.length ? rows : { message: 'Ainda não há questões oficiais importadas para esse filtro. As provas são importadas pelo script scripts/import-exam.ts após validação das fontes.' };
    }),
  def('getFormula', 'Busca fórmulas na Central de Fórmulas.', { query: { type: 'string' } }, z.object({ query: z.string().min(1).max(100) }),
    async (a, e) => (await e.db.execute(sql`select id, name, latex, description, variables, example from financial_formulas where contest_id = ${e.cid} and (name ilike ${'%' + a.query + '%'} or category ilike ${'%' + a.query + '%'} or description ilike ${'%' + a.query + '%'}) limit 6`)).rows),
  def('getExamSyllabus', 'Conteúdo programático: disciplinas, nº de questões no edital, peso e tópicos.', { subject: subjectEnum }, z.object({ subject: subj }),
    async (a, e) => (await e.db.execute(sql`select s.name, s.block, s.exam_questions, s.weight, json_agg(t.name order by t.sort) topics from subjects s join topics t on t.subject_id = s.id
      where s.contest_id = ${e.cid} ${a.subject ? sql`and s.slug = ${a.subject}` : sql``} group by s.id order by s.sort`)).rows),
  def('analyzeEssay', 'Corrige uma redação já salva pelo aluno na Central de Redação (id).', { essayId: { type: 'integer' } }, z.object({ essayId: z.number().int().positive() }),
    async (a, e) => gen.analyzeEssay(e.db, e.ctx, e.userId, a.essayId)),
];
}

export async function runTool(tools: ToolDef[], name: string, rawArgs: string, env: ToolEnv, conversationId: string | null) {
  const t = tools.find((x) => x.tool.name === name);
  let result: unknown; let status = 'ok'; let args: unknown = {};
  try {
    if (!t) throw new Error(`Ferramenta desconhecida: ${name}`);
    args = t.args.parse(JSON.parse(rawArgs || '{}'));
    result = await t.run(args as never, env);
  } catch (err) {
    status = 'error';
    result = { error: (err as Error).message };
  }
  await env.db.execute(sql`insert into ai_tool_executions (conversation_id, user_id, tool_name, args, result, status)
    values (${conversationId}, ${env.userId}, ${name}, ${JSON.stringify(args)}::jsonb, ${(() => { const j = JSON.stringify(result ?? null); return j.length > 20000 ? JSON.stringify({ truncated: true, size: j.length }) : j; })()}::jsonb, ${status})`);
  return { result, status };
}
