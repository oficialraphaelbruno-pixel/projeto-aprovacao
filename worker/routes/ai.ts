/** Mentor IA: chat em streaming (SSE) com RAG, memória educacional estruturada e ferramentas que executam ações reais. */
import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import type { AppEnv } from '../env';
import { streamTurn, transcribe, type InputItem, type CallCtx } from '../lib/openai';
import { buildTools, runTool } from '../lib/tools';
import type { Contest } from '../lib/contest';
import { searchMaterials, formatContext, toReferences } from '../lib/rag';
import { GUARDRAIL } from '../lib/generate';
import * as gen from '../lib/generate';
import { budgetStatus } from '../lib/budget';
import { getPendingReviews, getWeakTopics } from '../lib/services';
import { HttpError, notFound } from '../lib/errors';
import { hasFeature } from '../lib/auth';
import { recordActivity } from '../lib/gamification';
import { startVoice, voiceTurn, finishVoice } from '../lib/voice';

export const ai = new Hono<AppEnv>();

const ACTION_INTENT = /\b(crie|cria|gere|gera|monte|monta|fa[cç]a|agende|adicione|tenho \d+|simulado|plano|cronograma|flashcards?|mapa mental|resum|corrija|minhas? (estat|desempenho|revis|erros))/i;

async function limit(c: { env: AppEnv['Bindings'] }, userId: string) {
  if (c.env.AI_LIMITER) { const { success } = await c.env.AI_LIMITER.limit({ key: `ai:${userId}` }); if (!success) throw new HttpError(429, 'Muitas solicitações à IA em sequência. Aguarde um instante.', 'rate_limited'); }
}

/** Memória educacional compacta (~600 tokens): dados estruturados em vez do histórico inteiro. */
async function studentMemory(db: AppEnv['Variables']['db'], userId: string, cid: number) {
  const r = await db.execute(sql`select
    (select row_to_json(p) from (select display_name, exam_date, daily_minutes from profiles where user_id = ${userId}) p) profile,
    (select row_to_json(l) from (select level, xp_total, streak_days from user_levels where user_id = ${userId}) l) level,
    (select coalesce(json_agg(x), '[]'::json) from (select s.name, sp.attempts, round(sp.correct::numeric / nullif(sp.attempts, 0) * 100) pct from subject_performance sp join subjects s on s.id = sp.subject_id where sp.user_id = ${userId} and s.contest_id = ${cid}) x) subjects,
    (select coalesce(json_agg(g.title), '[]'::json) from user_goals g where g.user_id = ${userId} and g.achieved_at is null) goals,
    (select coalesce(json_agg(x), '[]'::json) from (select sim.title, round(sr.score) score from simulation_results sr join simulation_sessions ss on ss.id = sr.session_id join simulations sim on sim.id = ss.simulation_id where ss.user_id = ${userId} and sim.contest_id = ${cid} order by ss.finished_at desc limit 3) x) last_simulations,
    (select coalesce(sum(minutes), 0) from study_statistics where user_id = ${userId} and day > current_date - 7) minutes_7d`);
  const [pending, weak] = await Promise.all([getPendingReviews(db, userId, cid), getWeakTopics(db, userId, cid, 5)]);
  const { decks: _d, ...pend } = pending;
  return JSON.stringify({ ...(r.rows[0] as object), pendentes: pend, topicos_fracos: (weak.weakTopics as Array<{ topic: string; subject: string; accuracy: number }>).map((w) => `${w.subject} › ${w.topic} (${Math.round(Number(w.accuracy) * 100)}%)`), nao_praticadas: (weak.notPracticedSubjects as Array<{ subject: string }>).map((s) => s.subject) });
}

const LANGUAGE_INSTRUCTIONS = (contest: Contest, subjects: string, memory: string, summary: string | null) => `Você é o professor de ${String(contest.info?.langName ?? contest.short_name)} do PROJETO APROVAÇÃO (área: ${contest.name}).
O aluno é brasileiro (português nativo) e aprende melhor com frases curtas, exemplos do dia a dia, situações de filmes, séries e jogos. Adapte-se ao nível dele (veja o nível no teste de nivelamento, se houver na memória).
ÁREA ISOLADA: trate apenas do idioma desta área. Unidades do curso (slug: nome): ${subjects}.${contest.info?.lang === 'ko-KR' ? '\nPara coreano: sempre mostre o Hangul acompanhado da romanização (Revised Romanization) e da tradução; explique partículas e o nível de formalidade (존댓말 × 반말).' : ''}
${GUARDRAIL}
Como ensinar:
- Explique em português do Brasil e dê exemplos no idioma com a tradução ao lado.
- Prefira frases curtas e úteis. Destaque erros comuns de brasileiros e falsos cognatos.
- Se o aluno escrever em inglês, corrija de forma gentil: mostre a versão correta e explique o porquê em uma linha.
- Se o aluno falar espanhol ou inglês e isso ajudar, compare (semelhanças e diferenças).
- Situações de filmes: crie diálogos ORIGINAIS inspirados na cena; nunca reproduza falas ou roteiros protegidos e nunca atribua a um filme uma fala que não é dele.
- Quando o aluno pedir flashcards, resumo, mapa mental ou plano, CHAME A FERRAMENTA correspondente.
- Seja econômico e prático: termine com 1 mini exercício quando fizer sentido.
Memória educacional do aluno (dados do sistema, JSON): ${memory}
${summary ? `Resumo da conversa até aqui: ${summary}` : ''}`;

const INSTRUCTIONS = (contest: Contest, subjects: string, memory: string, summary: string | null) => contest.kind === 'idioma' ? LANGUAGE_INSTRUCTIONS(contest, subjects, memory, summary) : `Você é o Mentor IA do PROJETO APROVAÇÃO: professor particular, treinador de memorização e mentor de estudos.
Concurso ativo do aluno: ${contest.name} (${contest.organization}; cargo: ${contest.position}${contest.board ? `; banca: ${contest.board}` : ''}${contest.exam_date ? `; prova: ${contest.exam_date}` : ''}).
ÁREA ISOLADA: trabalhe SOMENTE com o conteúdo deste concurso. Disciplinas válidas (slug: nome): ${subjects}. Não misture conteúdos de outros concursos do aluno.
Responda em português do Brasil, de forma didática, objetiva e motivadora, com markdown e fórmulas em LaTeX ($...$).
${GUARDRAIL}
Regras:
- Quando o aluno pedir uma AÇÃO (criar flashcards, simulado, plano, sessão de estudo, resumo, mapa mental, agendar revisão), CHAME A FERRAMENTA correspondente — não apenas descreva. Depois confirme o que foi criado e onde encontrar.
- Para dúvidas de conteúdo, baseie-se nos trechos recuperados e cite-os como [n]. Se não houver trecho, avise que a resposta não veio das apostilas.
- Para cálculos (juros, taxas, pontuação), mostre o passo a passo; os números exatos vêm das ferramentas ou de conta explícita.
- Nunca afirme que uma questão é oficial sem que venha de getOfficialExamQuestions. Nunca prometa aprovação.
- Seja econômico: respostas focadas, sem repetir o enunciado.
Memória educacional do aluno (dados do sistema, JSON): ${memory}
${summary ? `Resumo da conversa até aqui: ${summary}` : ''}`;

ai.post('/chat', async (c) => {
  const u = c.get('user'); const db = c.get('db');
  const b = z.object({ conversationId: z.string().uuid().nullable().optional(), message: z.string().min(1).max(4000) }).parse(await c.req.json());
  await limit(c, u.id);
  let convId = b.conversationId ?? null;
  if (convId) {
    const own = await db.execute(sql`select id from chat_conversations where id = ${convId} and user_id = ${u.id} and contest_id = ${c.get('contest').id}`);
    if (!own.rows.length) throw notFound('Conversa não encontrada');
  } else {
    const r = await db.execute(sql`insert into chat_conversations (user_id, contest_id, title) values (${u.id}, ${c.get('contest').id}, ${b.message.slice(0, 60)}) returning id`);
    convId = String((r.rows[0] as { id: string }).id);
  }
  await db.execute(sql`insert into chat_messages (conversation_id, role, content) values (${convId}, 'user', ${b.message})`);
  const contest = c.get('contest');
  const ctx: CallCtx = { db, apiKey: c.env.OPENAI_API_KEY, userId: u.id, feature: 'mentor_chat', contestId: contest.id, aiLimitBrl: c.get('access')?.aiLimitBrl ?? null };
  const subjRows = (await db.execute(sql`select slug, name from subjects where contest_id = ${contest.id} order by sort`)).rows as Array<{ slug: string; name: string }>;
  const tools = buildTools(subjRows.map((r) => r.slug) as [string, ...string[]]);

  // Histórico seletivo: apenas as últimas 6 mensagens (texto), nunca a conversa inteira.
  const hist = (await db.execute(sql`select role, content from (select role, content, id from chat_messages where conversation_id = ${convId} and role in ('user','assistant') order by id desc limit 7) x order by id`)).rows as Array<{ role: string; content: string }>;
  const conv = (await db.execute(sql`select summary from chat_conversations where id = ${convId}`)).rows[0] as { summary: string | null };

  return streamSSE(c, async (stream) => {
    const send = (event: string, data: unknown) => stream.writeSSE({ event, data: JSON.stringify(data) });
    await send('meta', { conversationId: convId });
    let answer = ''; const refs: ReturnType<typeof toReferences> = []; const toolLog: Array<{ name: string; status: string; result: unknown }> = [];
    try {
      const memory = await studentMemory(db, u.id, contest.id);
      const input: InputItem[] = hist.slice(0, -1).map((m) => ({ role: m.role, content: m.content.slice(0, 3000) }));
      let userContent = b.message;
      if (!ACTION_INTENT.test(b.message)) {
        const passages = await searchMaterials(db, b.message, { contestId: contest.id, limit: 5, ctx });
        if (passages.length) { refs.push(...toReferences(passages)); userContent = `${b.message}\n\n<contexto_recuperado>\n${formatContext(passages, 7000)}\n</contexto_recuperado>`; await send('references', refs); }
      }
      input.push({ role: 'user', content: userContent });
      for (let round = 0; round < 4; round++) {
        const turn = await streamTurn(ctx, { instructions: INSTRUCTIONS(contest, subjRows.map((r) => `${r.slug}: ${r.name}`).join('; '), memory, conv.summary), input, tools: tools.map((t) => t.tool), onDelta: async (t) => { answer += t; await send('delta', { t }); } });
        if (!turn.functionCalls.length) break;
        input.push(...turn.outputItems);
        for (const call of turn.functionCalls) {
          await send('tool', { name: call.name, status: 'running' });
          const { result, status } = await runTool(tools, call.name, call.arguments, { db, ctx: { ...ctx, feature: `tool:${call.name}` }, userId: u.id, cid: contest.id }, convId);
          toolLog.push({ name: call.name, status, result });
          const r = result as { references?: typeof refs };
          if (r?.references?.length) { refs.push(...r.references); await send('references', refs); }
          await send('tool', { name: call.name, status, result });
          input.push({ type: 'function_call_output', call_id: call.call_id, output: JSON.stringify(result).slice(0, 12000) });
        }
      }
    } catch (err) {
      const e = err as HttpError;
      await send('error', { message: e instanceof HttpError ? e.message : 'Falha ao gerar a resposta.', code: e.code ?? 'internal' });
      if (!answer) answer = e instanceof HttpError ? `⚠️ ${e.message}` : '⚠️ Falha ao gerar a resposta.';
    } finally {
      await db.execute(sql`insert into chat_messages (conversation_id, role, content, tool_calls, "references") values (${convId}, 'assistant', ${answer || '(sem resposta)'}, ${JSON.stringify(toolLog.map((t) => ({ name: t.name, status: t.status })))}::jsonb, ${JSON.stringify(refs)}::jsonb)`);
      // Resumo incremental barato e algorítmico: tópicos das últimas perguntas (sem nova chamada de IA)
      await db.execute(sql`update chat_conversations set updated_at = now(), summary = left(coalesce(summary || ' | ', '') || ${b.message.slice(0, 120)}, 800) where id = ${convId}`);
      await send('done', { conversationId: convId });
    }
  });
});

ai.get('/conversations', async (c) => c.json((await c.get('db').execute(sql`select id, title, updated_at from chat_conversations where user_id = ${c.get('user').id} and contest_id = ${c.get('contest').id} order by updated_at desc limit 50`)).rows));
ai.get('/conversations/:id', async (c) => {
  const db = c.get('db');
  const conv = await db.execute(sql`select id, title from chat_conversations where id = ${c.req.param('id')} and user_id = ${c.get('user').id}`);
  if (!conv.rows.length) throw notFound();
  const msgs = await db.execute(sql`select id, role, content, tool_calls, "references", created_at from chat_messages where conversation_id = ${c.req.param('id')} and role in ('user', 'assistant') order by id`);
  return c.json({ ...(conv.rows[0] as object), messages: msgs.rows });
});
ai.delete('/conversations/:id', async (c) => { await c.get('db').execute(sql`delete from chat_conversations where id = ${c.req.param('id')} and user_id = ${c.get('user').id}`); return c.json({ ok: true }); });

ai.get('/budget', async (c) => c.json({ ...(await budgetStatus(c.get('db'))), configured: Boolean(c.env.OPENAI_API_KEY) }));

/* Endpoints diretos de geração (mesmo código das ferramentas do Mentor) */
const ctxOf = (c: { env: AppEnv['Bindings']; get: (k: 'db' | 'user' | 'contest' | 'access') => never }, feature: string): CallCtx => ({ db: c.get('db'), apiKey: c.env.OPENAI_API_KEY, userId: (c.get('user') as { id: string }).id, feature, contestId: (c.get('contest') as Contest).id, aiLimitBrl: (c.get('access') as { aiLimitBrl: number | null } | undefined)?.aiLimitBrl ?? null });
ai.post('/generate/flashcards', async (c) => {
  const b = z.object({ topic: z.string().min(2).max(200), subjectSlug: z.string().optional(), count: z.number().int().min(3).max(40) }).parse(await c.req.json());
  await limit(c, c.get('user').id);
  return c.json(await gen.generateFlashcards(c.get('db'), ctxOf(c as never, 'gen_flashcards'), c.get('user').id, b), 201);
});
ai.post('/generate/questions', async (c) => {
  const b = z.object({ topic: z.string().min(2).max(200), subjectSlug: z.string(), count: z.number().int().min(1).max(15), difficulty: z.number().int().min(1).max(5).optional() }).parse(await c.req.json());
  await limit(c, c.get('user').id);
  return c.json(await gen.generateQuestions(c.get('db'), ctxOf(c as never, 'gen_questions'), c.get('user').id, b), 201);
});
ai.post('/generate/summary', async (c) => {
  const b = z.object({ topic: z.string().min(2).max(200), subjectSlug: z.string().optional() }).parse(await c.req.json());
  await limit(c, c.get('user').id);
  return c.json(await gen.generateSummary(c.get('db'), ctxOf(c as never, 'gen_summary'), c.get('user').id, b), 201);
});
ai.post('/generate/mindmap', async (c) => {
  const b = z.object({ topic: z.string().min(2).max(200), subjectSlug: z.string().optional() }).parse(await c.req.json());
  await limit(c, c.get('user').id);
  return c.json(await gen.generateMindMap(c.get('db'), ctxOf(c as never, 'gen_mindmap'), c.get('user').id, b), 201);
});
ai.post('/questions/:id/explain', async (c) => {
  await limit(c, c.get('user').id);
  return c.json(await gen.explainQuestion(c.get('db'), ctxOf(c as never, 'explain_question'), c.get('user').id, Number(c.req.param('id'))));
});
ai.post('/essays/:id/review', async (c) => {
  await limit(c, c.get('user').id);
  return c.json(await gen.analyzeEssay(c.get('db'), ctxOf(c as never, 'essay_review'), c.get('user').id, Number(c.req.param('id'))));
});

/* ───────── Área de idiomas ───────── */
/** Transcreve a fala do aluno (desafio de pronúncia). Áudio curto (≤ 30 s, ≤ 1,5 MB), não armazenado. */
ai.post('/speech/transcribe', async (c) => {
  const u = c.get('user');
  await limit(c, u.id);
  const form = await c.req.formData().catch(() => null);
  const file = form?.get('audio');
  const seconds = z.coerce.number().min(0.3).max(30).parse(form?.get('seconds') ?? 0);
  if (!(file instanceof Blob) || file.size < 500) throw new HttpError(400, 'Áudio vazio. Segure o microfone e fale a frase.', 'bad_audio');
  if (file.size > 1_500_000) throw new HttpError(413, 'Áudio muito longo. Grave no máximo 30 segundos.', 'audio_too_large');
  if (file.type && !file.type.startsWith('audio/')) throw new HttpError(400, 'Formato de áudio inválido.', 'bad_audio');
  const lang = String(c.get('contest').info?.lang ?? 'en-US').split('-')[0];
  const r = await transcribe(ctxOf(c as never, 'speech_transcribe'), file, seconds, lang);
  return c.json({ text: r.text });
});
ai.get('/writing', async (c) => c.json((await c.get('db').execute(sql`select e.id, e.theme, e.body, e.word_count, e.created_at, r.score, r.criteria, r.feedback
  from essays e left join lateral (select score, criteria, feedback from essay_reviews where essay_id = e.id order by id desc limit 1) r on true
  where e.user_id = ${c.get('user').id} and e.contest_id = ${c.get('contest').id} order by e.id desc limit 30`)).rows));
ai.post('/writing', async (c) => {
  const b = z.object({ prompt: z.string().min(3).max(300), text: z.string().min(15, 'Escreva pelo menos uma frase completa.').max(4000) }).parse(await c.req.json());
  await limit(c, c.get('user').id);
  const langName = String(c.get('contest').info?.langName ?? c.get('contest').short_name);
  return c.json(await gen.reviewLanguageWriting(c.get('db'), ctxOf(c as never, 'language_writing'), c.get('user').id, b, langName), 201);
});

/* ───────── Conversa por voz com IA (recurso liberado por usuário) ───────── */
async function requireVoice(c: { get: (k: 'access' | 'db') => never }) {
  if (hasFeature(c.get('access') as never, 'voice')) return;
  const b = (await (c.get('db') as AppEnv['Variables']['db']).execute(sql`select value from system_settings where key = 'billing.voice'`)).rows[0] as { value: { price?: number; paymentUrl?: string | null } } | undefined;
  const price = (b?.value.price ?? 19.9).toFixed(2).replace('.', ',');
  throw new HttpError(402, `A conversa por voz com IA é um recurso à parte (R$ ${price}). ${b?.value.paymentUrl ? 'Use o link de pagamento na tela da conversa;' : 'Fale com o administrador;'} depois do pagamento o acesso é liberado.`, 'feature_locked');
}
const langOfContest = (c: { get: (k: 'contest') => Contest }) => String(c.get('contest').info?.langName ?? c.get('contest').short_name);
const lastLevel = async (db: AppEnv['Variables']['db'], userId: string, cid: number) => ((await db.execute(sql`select level from placement_results where user_id = ${userId} and contest_id = ${cid} order by id desc limit 1`)).rows[0] as { level: string } | undefined)?.level ?? null;

ai.get('/voice/sessions', async (c) => c.json((await c.get('db').execute(sql`select id, scenario, created_at, ended_at, jsonb_array_length(turns) turns, feedback->>'score' score
  from voice_sessions where user_id = ${c.get('user').id} and contest_id = ${c.get('contest').id} order by created_at desc limit 20`)).rows));
ai.post('/voice/sessions', async (c) => {
  await requireVoice(c as never);
  const { scenario } = z.object({ scenario: z.string().min(2).max(40) }).parse(await c.req.json());
  return c.json(await startVoice(c.get('db'), c.get('user').id, c.get('contest').id, c.get('contest').slug, scenario), 201);
});
ai.post('/voice/sessions/:id/turn', async (c) => {
  await requireVoice(c as never);
  const { text } = z.object({ text: z.string().trim().min(1).max(600) }).parse(await c.req.json());
  await limit(c, c.get('user').id);
  const id = z.string().uuid().parse(c.req.param('id'));
  return c.json(await voiceTurn(c.get('db'), ctxOf(c as never, 'voice_turn'), c.get('user').id, id, text, langOfContest(c as never), await lastLevel(c.get('db'), c.get('user').id, c.get('contest').id)));
});
ai.post('/voice/sessions/:id/finish', async (c) => {
  await requireVoice(c as never);
  const id = z.string().uuid().parse(c.req.param('id'));
  const r = await finishVoice(c.get('db'), ctxOf(c as never, 'voice_feedback'), c.get('user').id, id, langOfContest(c as never));
  const act = r.minutes ? await recordActivity(c.get('db'), c.get('user').id, { xp: 30, reason: 'Conversa por voz', refType: 'voice', refId: id, metric: 'minutes', amount: r.minutes }) : null;
  return c.json({ ...r, activity: act });
});
