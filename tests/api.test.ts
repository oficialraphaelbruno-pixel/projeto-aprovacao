/**
 * Testes de integração da API (Hono) contra um branch Neon real ("dev"), com JWT EdDSA assinado localmente.
 * O JWKS remoto é substituído por um JWKS local — o restante (rotas, SQL, regras) roda de verdade.
 */
import 'dotenv/config';
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { generateKeyPair, exportJWK, SignJWT, createLocalJWKSet } from 'jose';
import { neonConfig } from '@neondatabase/serverless';

neonConfig.fetchEndpoint = (host) => `https://${host}/sql`;
const AUTH = 'https://auth.test.local/aprovacao/auth';
let jwks: ReturnType<typeof createLocalJWKSet>;
vi.mock('jose', async (orig) => { const m = await orig<typeof import('jose')>(); return { ...m, createRemoteJWKSet: () => (h: never, t: never) => jwks(h, t) }; });

const DB = process.env.TEST_DATABASE_URL;
const run = DB ? describe : describe.skip;
let app: typeof import('../worker/index').default;
let token = ''; let token2 = '';
const env = { DATABASE_URL: DB!, NEON_AUTH_URL: AUTH, ASSETS: {} as Fetcher, ADMIN_EMAILS: 'e2e@projeto-aprovacao.test', ALLOWED_EMAILS: 'other@projeto-aprovacao.test' };
let sign: (sub: string, email: string) => Promise<string>;
const waits: Promise<unknown>[] = [];
const ctx = { waitUntil: (p: Promise<unknown>) => { waits.push(p); }, passThroughOnException() {}, props: {} } as unknown as ExecutionContext;
const call2 = <T = Record<string, unknown>>(m: string, p: string, b?: unknown) => call<T>(m, p, b);
async function call<T = Record<string, unknown>>(method: string, path: string, body?: unknown, tk = token, contest?: string): Promise<{ status: number; json: T }> {
  const res = await app.fetch(new Request(`http://localhost/api${path}`, { method, headers: { authorization: `Bearer ${tk}`, 'content-type': 'application/json', origin: 'http://localhost', ...(contest ? { 'x-contest': contest } : {}) }, body: body ? JSON.stringify(body) : undefined }), env, ctx);
  const text = await res.text();
  return { status: res.status, json: (text ? JSON.parse(text) : null) as T };
}

run('API (integração com Neon dev)', () => {
  beforeAll(async () => {
    const { publicKey, privateKey } = await generateKeyPair('EdDSA', { crv: 'Ed25519' });
    const jwk = { ...(await exportJWK(publicKey)), kid: 'test', alg: 'EdDSA' };
    jwks = createLocalJWKSet({ keys: [jwk] });
    sign = (sub: string, email: string) => new SignJWT({ email, name: 'Teste' }).setProtectedHeader({ alg: 'EdDSA', kid: 'test' }).setSubject(sub).setIssuer('https://auth.test.local').setAudience('https://auth.test.local').setIssuedAt().setExpirationTime('10m').sign(privateKey);
    token = await sign('test-user-e2e', 'e2e@projeto-aprovacao.test');
    token2 = await sign('test-user-other', 'other@projeto-aprovacao.test');
    app = (await import('../worker/index')).default;
  });

  it('rejeita requisição sem token e token inválido', async () => {
    expect((await call('GET', '/me', undefined, '')).status).toBe(401);
    expect((await call('GET', '/me', undefined, 'abc.def.ghi')).status).toBe(401);
  });
  it('health', async () => { const r = await call('GET', '/health'); expect(r.status).toBe(200); expect(r.json.db).toBe(true); });
  it('dashboard agrega indicadores e missões', async () => {
    const r = await call<{ missions: unknown[]; subjects: unknown[]; readiness: { index: number } }>('GET', '/dashboard');
    expect(r.status).toBe(200); expect(r.json.subjects.length).toBe(8); expect(r.json.missions.length).toBe(8); expect(r.json.readiness.index).toBeGreaterThanOrEqual(0);
  });
  it('frase do dia rotaciona entre 50 frases', async () => {
    const a = await call<{ id: number; total: number }>('GET', '/quotes/today'); const b = await call<{ id: number }>('GET', '/quotes/today?offset=1');
    expect(a.json.total).toBe(50); expect(a.json.id).not.toBe(b.json.id);
  });
  it('frases de impacto do "Por que eu quero passar?" ficam separadas e respeitam o regime', async () => {
    const bb = await call<{ id: number; theme: string; total: number }>('GET', '/quotes/why');
    const sl = await call<{ total: number }>('GET', '/quotes/why', undefined, token, 'prefeitura-santa-luzia');
    expect(bb.json.theme).toBe('a dor que me move'); expect(bb.json.total).toBe(35); expect(sl.json.total).toBe(40);
    const next = await call<{ id: number }>('GET', '/quotes/why?offset=1'); expect(next.json.id).not.toBe(bb.json.id);
  });
  it('perfil e metas "Por que eu quero passar?" persistem', async () => {
    expect((await call('PUT', '/me', { displayName: 'E2E', examDate: '2027-06-01', dailyMinutes: 90 })).status).toBe(200);
    const g = await call<{ id: number }>('POST', '/goals', { kind: 'financial', title: 'Reserva de emergência', targetValue: 30000 });
    expect(g.status).toBe(201);
    const list = await call<Array<{ id: number }>>('GET', '/goals'); expect(list.json.some((x) => x.id === g.json.id)).toBe(true);
    // isolamento: outro usuário não vê nem altera
    expect((await call<unknown[]>('GET', '/goals', undefined, token2)).json.some((x) => (x as { id: number }).id === g.json.id)).toBe(false);
    expect((await call('PUT', `/goals/${g.json.id}`, { achieved: true }, token2)).status).toBe(404);
    await call('DELETE', `/goals/${g.json.id}`);
  });
  it('flashcards: cria baralho, deduplica, revisa com FSRS e gera XP', async () => {
    const d = await call<{ deckId: number; added: number }>('POST', '/decks', { title: 'SFN (teste)', subjectSlug: 'conhecimentos-bancarios', cards: [{ front: 'Quem preside o CMN?', back: 'Ministro da Fazenda' }, { front: 'Quem preside o CMN?', back: 'Ministro da Fazenda' }, { front: 'Quem define a Selic?', back: 'Copom' }] });
    expect(d.status).toBe(201); expect(d.json.added).toBe(2);
    const q = await call<{ cards: Array<{ id: number; intervals: Record<string, number> }> }>('GET', `/review/queue?deck=${d.json.deckId}`);
    expect(q.json.cards.length).toBe(2); expect(q.json.cards[0].intervals['4']).toBeGreaterThan(q.json.cards[0].intervals['1']);
    const r = await call<{ next: { reps: number }; activity: { xpTotal: number } }>('POST', `/cards/${q.json.cards[0].id}/review`, { rating: 3 });
    expect(r.status).toBe(200); expect(r.json.next.reps).toBe(1); expect(r.json.activity.xpTotal).toBeGreaterThan(0);
    expect((await call('POST', `/cards/${q.json.cards[0].id}/review`, { rating: 3 }, token2)).status).toBe(404);
    await call('DELETE', `/decks/${d.json.deckId}`);
  });
  it('questões: resposta corrigida no servidor, erro vai ao caderno e simulado é corrigido', async () => {
    const { createDb } = await import('../worker/lib/db');
    const { sql } = await import('drizzle-orm');
    const db = createDb(DB!);
    const subj = (await db.execute(sql`select id from subjects where slug = 'conhecimentos-bancarios'`)).rows[0] as { id: number };
    const ids: number[] = [];
    for (let i = 0; i < 3; i++) {
      const q = await db.execute(sql`insert into questions (subject_id, origin, statement, content_hash) values (${subj.id}, 'manual', ${`[TESTE] Questão ${i}`}, ${`test-hash-${i}-${Date.now()}`}) returning id`);
      const id = Number((q.rows[0] as { id: number }).id); ids.push(id);
      await db.execute(sql`insert into question_options (question_id, label, text) values (${id}, 'A', 'Certa'), (${id}, 'B', 'Errada'), (${id}, 'C', 'Errada 2'), (${id}, 'D', 'Errada 3')`);
      await db.execute(sql`insert into answer_keys (question_id, correct_label, is_final) values (${id}, 'A', true)`);
    }
    const wrong = await call<{ isCorrect: boolean; correctLabel: string }>('POST', `/questions/${ids[0]}/answer`, { label: 'B', timeMs: 5000 });
    expect(wrong.json.isCorrect).toBe(false); expect(wrong.json.correctLabel).toBe('A');
    const errs = await call<Array<{ question_id: number }>>('GET', '/errors'); expect(errs.json.some((e) => e.question_id === ids[0])).toBe(true);
    const right = await call<{ isCorrect: boolean }>('POST', `/questions/${ids[1]}/answer`, { label: 'A' }); expect(right.json.isCorrect).toBe(true);

    const sim = await call<{ id: number; questionCount: number }>('POST', '/simulations', { source: 'errors', count: 10 });
    expect(sim.status).toBe(201); expect(sim.json.questionCount).toBeGreaterThanOrEqual(1);
    const run = await call<{ session: { id: number }; questions: Array<{ id: number; options: unknown[] } & Record<string, unknown>> }>('POST', `/simulations/${sim.json.id}/start`);
    expect(run.json.questions[0]).not.toHaveProperty('correct_label'); // gabarito não vaza durante a prova
    for (const q of run.json.questions) await call('PUT', `/simulation-sessions/${run.json.session.id}/answers/${q.id}`, { label: 'A' });
    const fin = await call<{ correct: number; score: number }>('POST', `/simulation-sessions/${run.json.session.id}/finish`);
    expect(fin.status).toBe(200); expect(fin.json.correct).toBe(run.json.questions.length); expect(fin.json.score).toBe(100);
    expect((await call('PUT', `/simulation-sessions/${run.json.session.id}/answers/${ids[0]}`, { label: 'B' })).status).toBe(400); // sessão encerrada
    await db.execute(sql`delete from questions where id = any(${`{${ids.join(',')}}`}::int[])`);
  });
  it('jogos: conteúdo do banco e resultado validado', async () => {
    const c = await call<{ items: Array<{ id: number }> }>('GET', '/games/desafio-das-siglas/content?n=5'); expect(c.json.items.length).toBe(5);
    const s = await call<{ sessionId: number; best: number }>('POST', '/games/desafio-das-siglas/sessions', { score: 300, correct: 2, wrong: 1, maxStreak: 2, durationSeconds: 30, results: c.json.items.slice(0, 3).map((x, i) => ({ gameQuestionId: x.id, refType: 'game', correct: i < 2 })) });
    expect(s.status).toBe(200); expect(s.json.best).toBeGreaterThanOrEqual(300);
    // XP proporcional: 10 + 2 acertos×4 + sequência 2×2 = 22
    expect((s.json as unknown as { xpGained: number }).xpGained).toBe(22);
    // Desafio do Mercado: itens gerados no navegador (sem id no banco) não podem quebrar o salvamento
    const calc = await call<{ xpGained: number }>('POST', '/games/desafio-do-mercado/sessions', { score: 500, correct: 5, wrong: 5, maxStreak: 3, durationSeconds: 90, results: Array.from({ length: 10 }, (_, i) => ({ gameQuestionId: i % 2 ? 0 : null, refType: 'game', correct: i < 5 })) });
    expect(calc.status).toBe(200); expect(calc.json.xpGained).toBe(36);
  });
  it('partidas da Arena contam minutos e questões no painel do próprio concurso', async () => {
    type D = { today: { minutes: number; questions: number; correct: number; games: number }; last14: Array<{ minutes: number; questions: number }> };
    const SL = 'prefeitura-santa-luzia';
    const before = await call<D>('GET', '/dashboard', undefined, token, SL); const bbBefore = await call<D>('GET', '/dashboard');
    const r = await call('POST', '/games/desafio-das-siglas/sessions', { score: 400, correct: 6, wrong: 2, maxStreak: 4, durationSeconds: 120, results: [] }, token, SL);
    expect(r.status).toBe(200);
    const after = await call<D>('GET', '/dashboard', undefined, token, SL); const bbAfter = await call<D>('GET', '/dashboard');
    expect(after.json.today.questions - before.json.today.questions).toBe(8);
    expect(after.json.today.correct - before.json.today.correct).toBe(6);
    expect(after.json.today.minutes - before.json.today.minutes).toBe(2);
    expect(after.json.today.games - before.json.today.games).toBe(1);
    expect(after.json.last14.at(-1)!.questions - before.json.last14.at(-1)!.questions).toBe(8);
    expect(bbAfter.json.today.questions).toBe(bbBefore.json.today.questions);
  });
  it('planejamento: sessão guiada e plano/ciclo algorítmicos', async () => {
    const g = await call<{ blocks: Array<{ minutes: number }> }>('POST', '/study-sessions/guided', { minutes: 30 });
    expect(g.status).toBe(201); expect(g.json.blocks.reduce((s, b) => s + b.minutes, 0)).toBeLessThanOrEqual(30);
    const p = await call<{ cycle: Array<{ minutes: number }> }>('POST', '/plans', { weeklyHours: 10 }); expect(p.json.cycle.length).toBe(8);
  });
  it('IA: sem chave retorna 503 controlado; resto da plataforma segue funcionando', async () => {
    const r = await call<{ code: string }>('POST', '/ai/generate/summary', { topic: 'Copom' }); expect([402, 503]).toContain(r.status);
    expect((await call('GET', '/glossary')).status).toBe(200);
  });
  it('smoke: todas as rotas GET respondem 200 (usuário admin)', async () => {
    const routes = ['/me', '/subjects', '/glossary', '/formulas', '/exams', '/news', '/bank-xray', '/questions?page=1', '/questions?status=erradas', '/simulations', '/errors', '/error-categories', '/decks',
      '/review/queue', '/review/calendar', '/plans/active', '/study-sessions', '/study-goals', '/analytics?dias=30', '/gamification', '/games', '/games/memoria-bancaria/content', '/games/quiz-relampago/content',
      '/games/escada-da-aprovacao/content', '/games/quem-faz-o-que/content', '/notes', '/summaries', '/mindmaps', '/essays', '/library', '/ai/conversations', '/ai/budget',
      '/admin/costs', '/admin/ai-settings', '/admin/jobs', '/admin/audit', '/admin/errors', '/admin/export'];
    const failed: string[] = [];
    for (const r of routes) { const res = await call('GET', r); if (res.status !== 200) failed.push(`${r} → ${res.status} ${JSON.stringify(res.json).slice(0, 120)}`); }
    expect(failed).toEqual([]);
  });
  it('orçamento da IA: reserva atômica, bloqueio ao exceder e liquidação', async () => {
    const { createDb } = await import('../worker/lib/db');
    const { reserve, settleAndLog, budgetStatus } = await import('../worker/lib/budget');
    const { sql } = await import('drizzle-orm');
    const db = createDb(DB!);
    const { monthBR } = await import('../worker/lib/dates');
    await db.execute(sql`delete from ai_budget_ledger where month = ${monthBR()}`);
    const cfg = { aiEnabled: true, monthlyBudgetBrl: 1, usdBrlRate: 5, chatModel: 'm', cheapModel: 'm', embeddingModel: 'e', maxOutputTokens: 100, prices: {} };
    const r1 = await reserve(db, cfg, 0.6);
    await expect(reserve(db, cfg, 0.6)).rejects.toMatchObject({ status: 402 }); // 0.6 + 0.6 > 1
    await settleAndLog(db, r1, { userId: null, feature: 'test', model: 'm', inputTokens: 10, cachedTokens: 0, outputTokens: 5, usd: 0.02, brl: 0.1, status: 'ok' });
    const st = await budgetStatus(db);
    expect(st.spentBrl).toBeCloseTo(0.1, 4); expect(st.reservedBrl).toBeCloseTo(0, 4);
    const r2 = await reserve(db, cfg, 0.6); // agora cabe: 0.1 + 0.6 <= 1
    await settleAndLog(db, r2, { userId: null, feature: 'test', model: 'm', inputTokens: 0, cachedTokens: 0, outputTokens: 0, usd: 0, brl: 0, status: 'error' });
    await expect(reserve(db, { ...cfg, aiEnabled: false }, 0.01)).rejects.toMatchObject({ status: 503 });
    await db.execute(sql`delete from ai_budget_ledger where month = ${monthBR()}`);
    await db.execute(sql`delete from ai_usage_logs where feature = 'test'`);
  });
  it('Mentor IA: streaming SSE + function calling executa ação real (OpenAI simulada)', async () => {
    const realFetch = globalThis.fetch; let call = 0; const bodies: Array<Record<string, unknown>> = [];
    const sse = (events: unknown[]) => new Response(events.map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(''), { headers: { 'content-type': 'text/event-stream' } });
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (!url.startsWith('https://api.openai.com/')) return realFetch(input, init);
      bodies.push(JSON.parse(String(init?.body))); call++;
      const usage = { input_tokens: 1200, output_tokens: 80, input_tokens_details: { cached_tokens: 0 } };
      if (call === 1) return sse([{ type: 'response.output_item.done', item: { type: 'function_call', call_id: 'c1', name: 'createStudySession', arguments: '{"minutes":30}' } }, { type: 'response.completed', response: { usage } }]);
      return sse([{ type: 'response.output_text.delta', delta: 'Montei sua sessão ' }, { type: 'response.output_text.delta', delta: 'de 30 minutos.' }, { type: 'response.completed', response: { usage } }]);
    }) as typeof fetch;
    try {
      const res = await app.fetch(new Request('http://localhost/api/ai/chat', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', origin: 'http://localhost' }, body: JSON.stringify({ message: 'Tenho 30 minutos para estudar hoje.' }) }), { ...env, OPENAI_API_KEY: 'sk-test' }, ctx);
      const text = await res.text();
      expect(res.status).toBe(200);
      expect(text).toContain('event: tool'); expect(text).toContain('"status":"ok"'); expect(text).toContain('Montei sua sess'); expect(text).toContain('event: done');
      expect(bodies[0].store).toBe(false); expect((bodies[0].tools as unknown[]).length).toBe(20);
      expect(JSON.stringify(bodies[1].input)).toContain('function_call_output');
      const conv = JSON.parse(text.split('event: meta')[1].split('data: ')[1].split('\n')[0]).conversationId;
      const saved = await call2('GET', `/ai/conversations/${conv}`);
      expect(JSON.stringify(saved.json)).toContain('Montei sua sessão de 30 minutos.');
      const sessions = await call2<Array<{ kind: string; plan: { createdBy: string } }>>('GET', '/study-sessions');
      expect(sessions.json.some((s) => s.kind === 'guided' && s.plan.createdBy === 'ai')).toBe(true);
    } finally { globalThis.fetch = realFetch; }
  });
  it('área de inglês: lições, jogos e frases próprios, sem misturar com os concursos', async () => {
    const EN = 'ingles';
    const subj = await call<Array<{ slug: string; topics: Array<{ lesson: { examples: unknown[] } | null }> }>>('GET', '/subjects', undefined, token, EN);
    expect(subj.json.length).toBe(9); expect(subj.json.every((x) => x.slug.startsWith('en-'))).toBe(true); expect(subj.json.some((x) => x.slug === 'en-esportes')).toBe(true);
    expect(subj.json.flatMap((x) => x.topics).every((t) => t.lesson && t.lesson.examples.length >= 3)).toBe(true);
    const games = (await call<Array<{ slug: string }>>('GET', '/games', undefined, token, EN)).json.map((g) => g.slug);
    expect(games).toEqual(expect.arrayContaining(['fale-a-frase', 'monte-a-frase', 'ouca-e-escreva', 'numeros-em-ingles', 'memoria-bancaria']));
    expect(games).not.toContain('desafio-do-mercado'); expect(games).not.toContain('duelo-de-formulas');
    const bbGames = (await call<Array<{ slug: string }>>('GET', '/games')).json.map((g) => g.slug);
    expect(bbGames).not.toContain('fale-a-frase'); expect(bbGames).toContain('desafio-do-mercado');
    const ph = await call<{ kind: string; items: Array<{ answer: string; prompt: string }> }>('GET', '/games/fale-a-frase/content?n=5', undefined, token, EN);
    expect(ph.json.kind).toBe('phrases'); expect(ph.json.items.length).toBe(5);
    expect((await call('GET', '/games/fale-a-frase/content', undefined, token)).status).toBe(404);
    const q = await call<{ theme: string }>('GET', '/quotes/today', undefined, token, EN); expect(['idiomas', 'idioma:ingles']).toContain(q.json.theme);
    const w = await call<{ theme: string }>('GET', '/quotes/why', undefined, token, EN); expect(['idiomas', 'idioma:ingles']).toContain(w.json.theme);
    const vocab = await call<Array<{ term: string }>>('GET', '/glossary', undefined, token, EN); expect(vocab.json.some((g) => g.term === 'deadline')).toBe(true);
    expect((await call<Array<{ term: string }>>('GET', '/glossary')).json.some((g) => g.term === 'deadline')).toBe(false);
    const dash = await call<{ readiness: { formula: string }; recommendations: Array<{ link: string }> }>('GET', '/dashboard', undefined, token, EN);
    expect(dash.json.readiness.formula).toContain('lições'); expect(dash.json.recommendations.some((r) => r.link === '/arena/fale-a-frase')).toBe(true);
  });
  it('inglês: transcrição da fala e correção da escrita (OpenAI simulada)', async () => {
    const realFetch = globalThis.fetch; const urls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (!url.startsWith('https://api.openai.com/')) return realFetch(input, init);
      urls.push(url);
      if (url.endsWith('/audio/transcriptions')) return Response.json({ text: 'I study English every day.' });
      const out = { corrected: 'She doesn\'t like coffee.', score: 7, level: 'A2', errors: [{ original: "She don't like", correction: "She doesn't like", explanation: 'Com she, use doesn\'t.' }], strengths: 'Frase clara.', tip: 'Revise do/does.' };
      return Response.json({ status: 'completed', usage: { input_tokens: 300, output_tokens: 120 }, output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(out) }] }] });
    }) as typeof fetch;
    try {
      const fd = new FormData(); fd.append('audio', new Blob([new Uint8Array(4000)], { type: 'audio/webm' }), 'a.webm'); fd.append('seconds', '3');
      const res = await app.fetch(new Request('http://localhost/api/ai/speech/transcribe', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'x-contest': 'ingles', origin: 'http://localhost' }, body: fd }), { ...env, OPENAI_API_KEY: 'sk-test' }, ctx);
      expect(res.status).toBe(200); expect(((await res.json()) as { text: string }).text).toBe('I study English every day.');
      const wres = await app.fetch(new Request('http://localhost/api/ai/writing', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'x-contest': 'ingles', 'content-type': 'application/json', origin: 'http://localhost' }, body: JSON.stringify({ prompt: 'Introduce yourself', text: "She don't like coffee and she study every day." }) }), { ...env, OPENAI_API_KEY: 'sk-test' }, ctx);
      expect(wres.status).toBe(201); const wj = await wres.json() as { score: number; errors: unknown[]; level: string };
      expect(wj.score).toBe(7); expect(wj.errors.length).toBe(1); expect(wj.level).toBe('A2');
      const list = await call<Array<{ score: number; criteria: { kind: string } }>>('GET', '/ai/writing', undefined, token, 'ingles');
      expect(list.json[0].criteria.kind).toBe('english');
      expect((await call<unknown[]>('GET', '/ai/writing')).json.length).toBe(0);
      expect(urls.some((u) => u.endsWith('/audio/transcriptions'))).toBe(true);
    } finally { globalThis.fetch = realFetch; }
  });
  it('convidados: só entram com convite, veem apenas as áreas liberadas e respeitam o teto de IA', async () => {
    const { neon } = await import('@neondatabase/serverless'); const q = neon(DB!);
    const guest = await sign('test-user-guest', 'guest@projeto-aprovacao.test');
    await q`delete from user_access where email = 'guest@projeto-aprovacao.test'`;
    expect((await call('GET', '/me', undefined, guest)).status).toBe(403);
    await q`insert into user_access (email, name, contests, ai_monthly_limit_brl) values ('guest@projeto-aprovacao.test', 'Convidada', '{ingles}', 0)`;
    await new Promise((r) => setTimeout(r, 10));
    const { invalidateAccess } = await import('../worker/lib/auth'); invalidateAccess();
    const cs = await call<Array<{ slug: string }>>('GET', '/contests', undefined, guest); expect(cs.json.map((x) => x.slug)).toEqual(['ingles']);
    const subj = await call<Array<{ slug: string }>>('GET', '/subjects', undefined, guest, 'banco-do-brasil');
    expect(subj.json.every((x) => x.slug.startsWith('en-'))).toBe(true);
    expect((await call('PUT', '/me/contest', { slug: 'banco-do-brasil' }, guest)).status).toBe(404);
    expect((await call('GET', '/admin/users', undefined, guest)).status).toBe(403);
    const ai = await app.fetch(new Request('http://localhost/api/ai/writing', { method: 'POST', headers: { authorization: `Bearer ${guest}`, 'content-type': 'application/json', origin: 'http://localhost' }, body: JSON.stringify({ prompt: 'Introduce yourself', text: 'My name is Ana and I live in Brazil.' }) }), { ...env, OPENAI_API_KEY: 'sk-test' }, ctx);
    expect(ai.status).toBe(429); expect(((await ai.json()) as { code: string }).code).toBe('ai_user_quota');
    await q`update user_access set status = 'disabled' where email = 'guest@projeto-aprovacao.test'`; invalidateAccess();
    expect((await call('GET', '/me', undefined, guest)).status).toBe(403);
    await q`delete from user_access where email = 'guest@projeto-aprovacao.test'`;
  });
  it('admin cria convite pelo plugin Admin do Neon Auth (simulado)', async () => {
    const realFetch = globalThis.fetch; const calls: Array<{ url: string; cookie: string | null }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (!url.startsWith(AUTH)) return realFetch(input, init);
      calls.push({ url, cookie: new Headers(init?.headers).get('cookie') });
      return Response.json({ user: { id: 'auth-new-user-1' } });
    }) as typeof fetch;
    try {
      const res = await app.fetch(new Request('http://localhost/api/admin/users', { method: 'POST', headers: { authorization: `Bearer ${token}`, cookie: 'session=abc', 'content-type': 'application/json', origin: 'http://localhost' },
        body: JSON.stringify({ email: 'Cunhada@Projeto-Aprovacao.test', password: 'senha-temp-123', name: 'Cunhada', contests: ['ingles'], aiMonthlyLimitBrl: 5 }) }), env, ctx);
      expect(res.status).toBe(201);
      expect(calls[0].url).toBe(`${AUTH}/admin/create-user`); expect(calls[0].cookie).toBe('session=abc');
      const list = await call<Array<{ email: string; contests: string[]; ai_monthly_limit_brl: string }>>('GET', '/admin/users');
      const row = list.json.find((x) => x.email === 'cunhada@projeto-aprovacao.test')!;
      expect(row.contests).toEqual(['ingles']); expect(Number(row.ai_monthly_limit_brl)).toBe(5);
      const st = await app.fetch(new Request('http://localhost/api/admin/users/cunhada%40projeto-aprovacao.test/status', { method: 'POST', headers: { authorization: `Bearer ${token}`, cookie: 'session=abc', 'content-type': 'application/json', origin: 'http://localhost' }, body: JSON.stringify({ active: false }) }), env, ctx);
      expect(st.status).toBe(200);
      expect(calls.at(-1)!.url).toBe(`${AUTH}/admin/ban-user`);
    } finally {
      globalThis.fetch = realFetch;
      const { neon } = await import('@neondatabase/serverless'); await neon(DB!)`delete from user_access where email = 'cunhada@projeto-aprovacao.test'`;
    }
  });
  it('coreano: área própria (Hangul, K-dramas, sem esportes/finanças) e números em coreano', async () => {
    const KO = 'coreano';
    const subj = await call<Array<{ slug: string; topics: Array<{ lesson: { examples: Array<{ rom?: string }> } | null }> }>>('GET', '/subjects', undefined, token, KO);
    expect(subj.json.map((x) => x.slug)).toEqual(['ko-hangul', 'ko-fundamentos', 'ko-gramatica', 'ko-vocabulario', 'ko-cultura', 'ko-girias']);
    expect(subj.json.flatMap((x) => x.topics).every((t) => t.lesson!.examples.every((e) => e.rom))).toBe(true);
    const games = (await call<Array<{ slug: string }>>('GET', '/games', undefined, token, KO)).json.map((g) => g.slug);
    expect(games).toContain('numeros-em-coreano'); expect(games).not.toContain('numeros-em-ingles'); expect(games).toContain('fale-a-frase');
    expect((await call<Array<{ slug: string }>>('GET', '/games', undefined, token, 'ingles')).json.map((g) => g.slug)).not.toContain('numeros-em-coreano');
    const ph = await call<{ items: Array<{ explanation: string | null }> }>('GET', '/games/fale-a-frase/content?n=5', undefined, token, KO);
    expect(ph.json.items.every((i) => !!i.explanation)).toBe(true);
    const q = await call<{ theme: string }>('GET', '/quotes/today', undefined, token, KO); expect(['idiomas', 'idioma:coreano']).toContain(q.json.theme);
  });
  it('nivelamento: perguntas sem gabarito, correção no servidor e trilha pelo nível', async () => {
    const g = await call<{ available: boolean; items: Array<{ id: string; answer?: string; options: string[] }> }>('GET', '/placement', undefined, token, 'ingles');
    expect(g.json.available).toBe(true); expect(g.json.items.length).toBe(20); expect(g.json.items.every((i) => i.answer === undefined)).toBe(true);
    const { placementBank } = await import('../worker/lib/placement');
    const answers = Object.fromEntries(placementBank('ingles')!.filter((x) => x.level === 'A1' || x.level === 'A2').map((x) => [x.id, x.answer]));
    const r = await call<{ level: string; start: { slug: string } }>('POST', '/placement', { answers }, token, 'ingles');
    expect(r.status).toBe(201); expect(r.json.level).toBe('A2'); expect(r.json.start.slug).not.toBe('en-fundamentos');
    const d = await call<{ placement: { level: string } }>('GET', '/dashboard', undefined, token, 'ingles'); expect(d.json.placement.level).toBe('A2');
    expect((await call('GET', '/placement', undefined, token)).json).toMatchObject({ available: false });
  });
  it('conversa por voz: bloqueada sem o recurso (402) e completa com o recurso (OpenAI simulada)', async () => {
    const { neon } = await import('@neondatabase/serverless'); const q = neon(DB!);
    const guest = await sign('test-user-guest2', 'guest2@projeto-aprovacao.test');
    await q`delete from user_access where email = 'guest2@projeto-aprovacao.test'`;
    await q`insert into user_access (email, name, contests, ai_monthly_limit_brl, features) values ('guest2@projeto-aprovacao.test', 'Convidada 2', '{coreano}', 5, '{}')`;
    const { invalidateAccess } = await import('../worker/lib/auth'); invalidateAccess();
    const cat = await call<{ unlocked: boolean; price: number; scenarios: unknown[] }>('GET', '/voice/scenarios', undefined, guest);
    expect(cat.json.unlocked).toBe(false); expect(cat.json.scenarios.length).toBeGreaterThan(3);
    const locked = await call<{ code: string }>('POST', '/ai/voice/sessions', { scenario: 'cafe' }, guest); expect(locked.status).toBe(402); expect(locked.json.code).toBe('feature_locked');
    await q`delete from user_access where email = 'guest2@projeto-aprovacao.test'`; invalidateAccess();
    // Titular: fluxo completo com OpenAI simulada
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (!url.startsWith('https://api.openai.com/')) return realFetch(input, init);
      const body = JSON.parse(String(init?.body)); const name = body.text?.format?.name;
      const out = name === 'turno_conversa' ? { reply: '아메리카노 한 잔이요? 사이즈는요?', reply_pt: 'Um americano? E o tamanho?', romanization: 'amerikano han janiyo? saijeuneunyo?', correction: 'Você disse … → melhor: 아메리카노 한 잔 주세요.', end: false }
        : { summary: 'Boa conversa.', score: 7, level: 'A1', mistakes: [{ said: '아메리카노 주세요', better: '아메리카노 한 잔 주세요 (amerikano han jan juseyo)', explanation: 'Use o contador 잔.' }], phrases: [{ text: '아이스로 주세요', pt: 'Gelado, por favor' }], tip: 'Treine os contadores.' };
      return Response.json({ status: 'completed', usage: { input_tokens: 200, output_tokens: 80 }, output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(out) }] }] });
    }) as typeof fetch;
    const req = (path: string, b: unknown) => app.fetch(new Request(`http://localhost/api${path}`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'x-contest': 'coreano', 'content-type': 'application/json', origin: 'http://localhost' }, body: JSON.stringify(b) }), { ...env, OPENAI_API_KEY: 'sk-test' }, ctx);
    try {
      const st = await req('/ai/voice/sessions', { scenario: 'cafe' }); expect(st.status).toBe(201);
      const { id, turns } = await st.json() as { id: string; turns: Array<{ text: string }> }; expect(turns[0].text).toContain('주문');
      const t = await req(`/ai/voice/sessions/${id}/turn`, { text: '아메리카노 주세요' }); expect(t.status).toBe(200);
      const tj = await t.json() as { reply: string; romanization: string; correction: string }; expect(tj.romanization).toContain('amerikano'); expect(tj.correction).toContain('잔');
      const f = await req(`/ai/voice/sessions/${id}/finish`, {}); expect(f.status).toBe(200);
      const fj = await f.json() as { feedback: { score: number; mistakes: unknown[] } }; expect(fj.feedback.score).toBe(7); expect(fj.feedback.mistakes.length).toBe(1);
      expect((await req(`/ai/voice/sessions/${id}/turn`, { text: 'oi' })).status).toBe(409);
    } finally { globalThis.fetch = realFetch; }
  });
  it('concursos isolados: Bancário e Prefeitura não se misturam', async () => {
    const SL = 'prefeitura-santa-luzia';
    const list = await call<Array<{ slug: string }>>('GET', '/contests'); expect(list.json.map((x) => x.slug)).toEqual(expect.arrayContaining(['banco-do-brasil', SL]));
    const bbSubj = await call<Array<{ slug: string }>>('GET', '/subjects'); const slSubj = await call<Array<{ slug: string }>>('GET', '/subjects', undefined, token, SL);
    expect(bbSubj.json.length).toBe(8); expect(slSubj.json.length).toBe(5);
    expect(slSubj.json.every((x) => x.slug.startsWith('sl-'))).toBe(true); expect(bbSubj.json.some((x) => x.slug.startsWith('sl-'))).toBe(false);
    // glossário, fórmulas, provas e jogos separados
    const slGloss = await call<Array<{ term: string }>>('GET', '/glossary', undefined, token, SL); expect(slGloss.json.some((g) => g.term === 'Pregão')).toBe(true); expect(slGloss.json.some((g) => g.term === 'Taxa Selic')).toBe(false);
    const bbGloss = await call<Array<{ term: string }>>('GET', '/glossary'); expect(bbGloss.json.some((g) => g.term === 'Pregão')).toBe(false);
    const slExams = await call<Array<{ slug: string }>>('GET', '/exams', undefined, token, SL); expect(slExams.json.map((e) => e.slug)).toEqual(['santa-luzia-2027-analista-administrativo']);
    const slGames = await call<Array<{ slug: string }>>('GET', '/games', undefined, token, SL); expect(slGames.json.some((g) => g.slug === 'simulador-de-agencia')).toBe(false); expect(slGames.json.some((g) => g.slug === 'quem-faz-o-que')).toBe(true);
    const slQuem = await call<{ items: Array<{ answer: string }> }>('GET', '/games/quem-faz-o-que/content?n=20', undefined, token, SL); expect(slQuem.json.items.some((i) => ['CMN', 'BCB', 'Copom'].includes(i.answer))).toBe(false);
    // baralho criado na Prefeitura não aparece no Bancário (e vice-versa)
    const d = await call<{ deckId: number }>('POST', '/decks', { title: 'Licitações (SL)', cards: [{ front: 'Modalidade para bens comuns?', back: 'Pregão' }] }, token, SL);
    expect((await call<Array<{ id: number }>>('GET', '/decks', undefined, token, SL)).json.some((x) => x.id === d.json.deckId)).toBe(true);
    expect((await call<Array<{ id: number }>>('GET', '/decks')).json.some((x) => x.id === d.json.deckId)).toBe(false);
    const qBB = await call<{ cards: Array<{ deck: string }> }>('GET', '/review/queue'); expect(qBB.json.cards.some((x) => x.deck === 'Licitações (SL)')).toBe(false);
    // questões oficiais do BB não aparecem na Prefeitura; simulado sem questões é recusado ali
    expect((await call<{ total: number }>('GET', '/questions?origem=official', undefined, token, SL)).json.total).toBe(0);
    expect((await call('POST', '/simulations', { source: 'random', count: 5 }, token, SL)).status).toBe(400);
    // dashboard da Prefeitura só tem disciplinas da Prefeitura
    const dash = await call<{ subjects: Array<{ slug: string }> }>('GET', '/dashboard', undefined, token, SL); expect(dash.json.subjects.every((x) => x.slug.startsWith('sl-'))).toBe(true);
    // concurso ativo fica salvo no perfil
    expect((await call('PUT', '/me/contest', { slug: SL })).status).toBe(200);
    expect((await call<{ profile: { active_contest: string } }>('GET', '/me')).json.profile.active_contest).toBe(SL);
    await call('PUT', '/me/contest', { slug: 'banco-do-brasil' });
    await call('DELETE', `/decks/${d.json.deckId}`, undefined, token, SL);
  });
  it('admin: usuário comum não acessa', async () => { expect((await call('GET', '/admin/costs', undefined, token2)).status).toBe(403); });
  it('validação: rejeita payload inválido', async () => { expect((await call('POST', '/decks', { title: '' })).status).toBe(400); });
});
