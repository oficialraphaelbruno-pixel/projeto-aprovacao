/** Painel administrativo: Central de Consumo e Custos, orçamento da IA, materiais, tarefas de processamento, auditoria e exportação. */
import { Hono } from 'hono';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import type { AppEnv } from '../env';
import { requireAdmin, invalidateAccess } from '../lib/auth';
import { budgetStatus, invalidateAiConfig } from '../lib/budget';
import { chunkPages } from '../lib/chunk';
import { embed } from '../lib/openai';
import { badRequest, notFound, HttpError } from '../lib/errors';
import { monthBR, todayBR } from '../lib/dates';

export const admin = new Hono<AppEnv>();
admin.use('*', requireAdmin);
const id = (v: string) => { const n = Number(v); if (!Number.isInteger(n) || n <= 0) throw badRequest('id inválido'); return n; };
const THRESHOLDS = [50, 70, 85, 95];

/** Registra alertas de 50/70/85/95% (idempotente por período). */
async function evaluateAlerts(db: AppEnv['Variables']['db'], items: Array<{ provider: string; metric: string; value: number; limit: number; period: string }>) {
  for (const it of items) {
    if (!it.limit) continue;
    const pct = (it.value / it.limit) * 100;
    for (const t of THRESHOLDS.filter((t) => pct >= t)) {
      await db.execute(sql`insert into usage_alerts (provider, metric, threshold, period, value, limit_value) values (${it.provider}, ${it.metric}, ${t}, ${it.period}, ${it.value}, ${it.limit}) on conflict do nothing`);
    }
  }
}

admin.get('/costs', async (c) => {
  const db = c.get('db');
  const [budget, r] = await Promise.all([budgetStatus(db), db.execute(sql`select
    pg_database_size(current_database()) db_bytes,
    (select value from system_settings where key = 'limits.neon') neon_limits,
    (select value from system_settings where key = 'limits.cloudflare') cf_limits,
    (select coalesce(value, 0) from resource_usage where provider = 'cloudflare' and metric = 'api_requests' and day = ${todayBR()}::date) cf_requests_today,
    (select coalesce(json_agg(x order by x.day), '[]'::json) from (select day::text, value from resource_usage where provider = 'cloudflare' and metric = 'api_requests' and day > current_date - 30) x) cf_requests_series,
    (select count(*) from study_materials) materials, (select coalesce(sum(pages), 0) from study_materials) pages,
    (select count(*) from document_chunks) chunks, (select count(*) from document_embeddings) embeddings,
    (select count(*) from questions) questions, (select count(*) from flashcards) flashcards,
    (select count(*) from ai_usage_logs) ai_calls_total,
    (select coalesce(json_agg(x order by x.day), '[]'::json) from (select (created_at at time zone 'America/Sao_Paulo')::date::text as day, count(*) calls, sum(input_tokens) input_tokens, sum(output_tokens) output_tokens, round(sum(cost_brl), 4) cost_brl
      from ai_usage_logs where created_at > now() - interval '30 days' group by 1) x) ai_daily,
    (select coalesce(json_agg(x), '[]'::json) from (select model, count(*) calls, sum(input_tokens) input_tokens, sum(cached_tokens) cached_tokens, sum(output_tokens) output_tokens, round(sum(cost_usd), 6) cost_usd, round(sum(cost_brl), 4) cost_brl
      from ai_usage_logs where to_char(created_at at time zone 'America/Sao_Paulo', 'YYYY-MM') = ${monthBR()} group by model) x) ai_by_model,
    (select coalesce(json_agg(x), '[]'::json) from (select feature, count(*) calls, round(sum(cost_brl), 4) cost_brl from ai_usage_logs where created_at > now() - interval '30 days' group by feature order by 3 desc) x) ai_by_feature,
    (select round(coalesce(sum(cost_brl), 0), 4) from ai_usage_logs where created_at > now() - interval '1 day') cost_day,
    (select round(coalesce(sum(cost_brl), 0), 4) from ai_usage_logs where created_at > now() - interval '7 days') cost_week,
    (select coalesce(json_agg(x order by x.created_at desc), '[]'::json) from (select * from usage_alerts order by created_at desc limit 20) x) alerts`)]);
  const row = r.rows[0] as Record<string, unknown> & { db_bytes: number; neon_limits: { storageBytes: number }; cf_limits: { requestsPerDay: number }; cf_requests_today: number };
  const day = Number(todayBR().slice(8, 10)); const daysInMonth = new Date(Number(todayBR().slice(0, 4)), Number(todayBR().slice(5, 7)), 0).getDate();
  const forecastBrl = day ? (budget.spentBrl / day) * daysInMonth : 0;
  await evaluateAlerts(db, [
    { provider: 'openai', metric: 'budget_brl', value: budget.spentBrl, limit: budget.budgetBrl, period: monthBR() },
    { provider: 'neon', metric: 'storage_bytes', value: Number(row.db_bytes), limit: row.neon_limits?.storageBytes ?? 0, period: monthBR() },
    { provider: 'cloudflare', metric: 'requests_day', value: Number(row.cf_requests_today), limit: row.cf_limits?.requestsPerDay ?? 0, period: todayBR() },
  ]);
  return c.json({ ...row, budget, forecastBrl, disclaimer: 'Contadores e projeções calculados pelo próprio app (estimativas). Consulte os painéis oficiais do Cloudflare, da Neon e da OpenAI para valores faturáveis.' });
});

admin.get('/ai-settings', async (c) => c.json((await c.get('db').execute(sql`select s.*, (select json_agg(m) from ai_models m) models from ai_settings s where id = 1`)).rows[0]));
admin.put('/ai-settings', async (c) => {
  const b = z.object({ monthlyBudgetBrl: z.number().min(0).max(5000).optional(), usdBrlRate: z.number().min(1).max(20).optional(), aiEnabled: z.boolean().optional(),
    chatModel: z.string().max(60).optional(), cheapModel: z.string().max(60).optional(), maxOutputTokens: z.number().int().min(200).max(8000).optional() }).parse(await c.req.json());
  const db = c.get('db');
  await db.execute(sql`update ai_settings set monthly_budget_brl = coalesce(${b.monthlyBudgetBrl ?? null}, monthly_budget_brl), usd_brl_rate = coalesce(${b.usdBrlRate ?? null}, usd_brl_rate),
    ai_enabled = coalesce(${b.aiEnabled ?? null}, ai_enabled), chat_model = coalesce(${b.chatModel ?? null}, chat_model), cheap_model = coalesce(${b.cheapModel ?? null}, cheap_model),
    max_output_tokens = coalesce(${b.maxOutputTokens ?? null}, max_output_tokens), updated_at = now() where id = 1`);
  await db.execute(sql`insert into audit_logs (user_id, action, entity, data) values (${c.get('user').id}, 'ai_settings_update', 'ai_settings', ${JSON.stringify(b)}::jsonb)`);
  invalidateAiConfig();
  return c.json({ ok: true });
});
admin.put('/ai-models/:id', async (c) => {
  const b = z.object({ inputPerMtok: z.number().min(0), cachedInputPerMtok: z.number().min(0), outputPerMtok: z.number().min(0), purpose: z.enum(['chat', 'cheap', 'embedding']).optional() }).parse(await c.req.json());
  await c.get('db').execute(sql`insert into ai_models (id, purpose, input_per_mtok, cached_input_per_mtok, output_per_mtok) values (${c.req.param('id')}, ${b.purpose ?? 'chat'}, ${b.inputPerMtok}, ${b.cachedInputPerMtok}, ${b.outputPerMtok})
    on conflict (id) do update set input_per_mtok = excluded.input_per_mtok, cached_input_per_mtok = excluded.cached_input_per_mtok, output_per_mtok = excluded.output_per_mtok, updated_at = now()`);
  invalidateAiConfig();
  return c.json({ ok: true });
});
admin.post('/alerts/:id/ack', async (c) => { await c.get('db').execute(sql`update usage_alerts set acknowledged_at = now() where id = ${id(c.req.param('id'))}`); return c.json({ ok: true }); });

/* ───────── Materiais: upload pela interface (texto extraído no navegador com pdf.js; o arquivo não vai para o Worker) ───────── */
admin.post('/materials', async (c) => {
  const b = z.object({ title: z.string().min(2).max(300), fileName: z.string().max(300), fileHash: z.string().regex(/^[a-f0-9]{64}$/), fileSize: z.number().int().positive(), pages: z.number().int().positive().max(5000),
    subjectSlug: z.string().nullable().optional(), author: z.string().max(200).nullable().optional(), publishedYear: z.number().int().min(1990).max(2100).nullable().optional(), relevance: z.number().int().min(1).max(5).optional() }).parse(await c.req.json());
  const db = c.get('db');
  const dup = await db.execute(sql`select id, status from study_materials where file_hash = ${b.fileHash}`);
  if (dup.rows.length) {
    const d = dup.rows[0] as { id: number; status: string };
    const resume = await db.execute(sql`select coalesce(max(page_number), 0) last from document_pages where material_id = ${d.id}`);
    return c.json({ id: d.id, duplicate: true, status: d.status, resumeFromPage: Number((resume.rows[0] as { last: number }).last) + 1 });
  }
  const m = await db.execute(sql`insert into study_materials (title, contest_id, subject_id, file_name, file_hash, file_size, pages, author, published_year, relevance, status, classification)
    values (${b.title}, ${c.get('contest').id}, (select id from subjects where slug = ${b.subjectSlug ?? null} and contest_id = ${c.get('contest').id}), ${b.fileName}, ${b.fileHash}, ${b.fileSize}, ${b.pages}, ${b.author ?? null}, ${b.publishedYear ?? null}, ${b.relevance ?? 3}, 'extracting',
      ${JSON.stringify({ subject: b.subjectSlug ?? null, source: 'upload_web' })}::jsonb) returning id`);
  const mid = Number((m.rows[0] as { id: number }).id);
  await db.execute(sql`insert into processing_jobs (kind, status, material_id, label, total, checkpoint) values ('pdf_import', 'running', ${mid}, ${b.title}, ${b.pages}, '{"page":0}'::jsonb)`);
  await db.execute(sql`insert into audit_logs (user_id, action, entity, entity_id) values (${c.get('user').id}, 'material_create', 'study_materials', ${String(mid)})`);
  return c.json({ id: mid, duplicate: false, resumeFromPage: 1 }, 201);
});

/** Recebe um lote de páginas (≤ 25), grava páginas e trechos e atualiza o checkpoint. Retomável. */
admin.post('/materials/:id/pages', async (c) => {
  const b = z.object({ pages: z.array(z.object({ n: z.number().int().positive(), text: z.string().max(60000) })).min(1).max(25) }).parse(await c.req.json());
  const db = c.get('db'); const mid = id(c.req.param('id'));
  const pages = b.pages.filter((p) => p.text.trim().length > 0);
  if (pages.length) {
    await db.execute(sql`insert into document_pages (material_id, page_number, text) values ${sql.join(pages.map((p) => sql`(${mid}, ${p.n}, ${p.text})`), sql`, `)} on conflict (material_id, page_number) do update set text = excluded.text`);
    const chunks = chunkPages(pages);
    for (const ch of chunks) {
      const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ch.content));
      const hash = [...new Uint8Array(d)].slice(0, 20).map((x) => x.toString(16).padStart(2, '0')).join('');
      await db.execute(sql`insert into document_chunks (material_id, page_start, page_end, content, token_count, content_hash) values (${mid}, ${ch.pageStart}, ${ch.pageEnd}, ${ch.content}, ${ch.tokenCount}, ${hash}) on conflict do nothing`);
    }
  }
  const last = Math.max(...b.pages.map((p) => p.n));
  const empty = b.pages.length - pages.length;
  await db.execute(sql`update processing_jobs set progress = greatest(progress, ${last}), checkpoint = jsonb_build_object('page', greatest((checkpoint->>'page')::int, ${last})), updated_at = now() where material_id = ${mid} and kind = 'pdf_import'`);
  if (empty) await db.execute(sql`insert into import_logs (job_id, level, message, data) select id, 'warn', 'Páginas sem texto extraível (podem exigir OCR no importador local)', ${JSON.stringify({ pages: b.pages.filter((p) => !p.text.trim()).map((p) => p.n) })}::jsonb from processing_jobs where material_id = ${mid} and kind = 'pdf_import'`);
  return c.json({ ok: true, lastPage: last });
});

admin.post('/materials/:id/complete', async (c) => {
  const db = c.get('db'); const mid = id(c.req.param('id'));
  await db.execute(sql`update study_materials set status = 'chunked' where id = ${mid}`);
  await db.execute(sql`update processing_jobs set status = 'done', updated_at = now() where material_id = ${mid} and kind = 'pdf_import'`);
  const ex = await db.execute(sql`select 1 from processing_jobs where material_id = ${mid} and kind = 'embeddings' and status <> 'done'`);
  if (!ex.rows.length) await db.execute(sql`insert into processing_jobs (kind, status, material_id, label, total) select 'embeddings', 'queued', ${mid}, 'Embeddings: ' || title, (select count(*) from document_chunks where material_id = ${mid}) from study_materials where id = ${mid}`);
  return c.json({ ok: true });
});

/** Processa o próximo lote de embeddings de um material (64 trechos/chamada). O cliente chama em loop; retomável. */
admin.post('/materials/:id/embed-batch', async (c) => {
  const db = c.get('db'); const mid = id(c.req.param('id'));
  const pending = (await db.execute(sql`select c.id, c.content from document_chunks c where c.material_id = ${mid} and not exists (select 1 from document_embeddings e where e.chunk_id = c.id) order by c.id limit 64`)).rows as Array<{ id: number; content: string }>;
  if (!pending.length) {
    await db.execute(sql`update study_materials set status = 'ready' where id = ${mid}`);
    await db.execute(sql`update processing_jobs set status = 'done', progress = total, updated_at = now() where material_id = ${mid} and kind = 'embeddings'`);
    return c.json({ done: true, processed: 0 });
  }
  await db.execute(sql`update processing_jobs set status = 'running', attempts = attempts + 1, updated_at = now() where material_id = ${mid} and kind = 'embeddings'`);
  try {
    const vectors = await embed({ db, apiKey: c.env.OPENAI_API_KEY, userId: c.get('user').id, feature: 'ingest' }, pending.map((p) => p.content.slice(0, 8000)));
    const model = (await db.execute(sql`select embedding_model from ai_settings where id = 1`)).rows[0] as { embedding_model: string };
    await db.execute(sql`insert into document_embeddings (chunk_id, model, embedding) values ${sql.join(pending.map((p, i) => sql`(${p.id}, ${model.embedding_model}, ${JSON.stringify(vectors[i])}::vector)`), sql`, `)} on conflict do nothing`);
    await db.execute(sql`update processing_jobs set progress = (select count(*) from document_embeddings e join document_chunks c on c.id = e.chunk_id where c.material_id = ${mid}), error = null, updated_at = now() where material_id = ${mid} and kind = 'embeddings'`);
    return c.json({ done: false, processed: pending.length });
  } catch (e) {
    await db.execute(sql`update processing_jobs set status = 'failed', error = ${(e as Error).message}, updated_at = now() where material_id = ${mid} and kind = 'embeddings'`);
    throw e;
  }
});

admin.put('/materials/:id', async (c) => {
  const b = z.object({ title: z.string().min(2).max(300).optional(), subjectSlug: z.string().nullable().optional(), relevance: z.number().int().min(1).max(5).optional(), author: z.string().max(200).nullable().optional() }).parse(await c.req.json());
  await c.get('db').execute(sql`update study_materials set title = coalesce(${b.title ?? null}, title), relevance = coalesce(${b.relevance ?? null}, relevance), author = coalesce(${b.author ?? null}, author),
    subject_id = case when ${b.subjectSlug !== undefined} then (select id from subjects where slug = ${b.subjectSlug ?? null}) else subject_id end where id = ${id(c.req.param('id'))}`);
  return c.json({ ok: true });
});
admin.delete('/materials/:id', async (c) => {
  const db = c.get('db'); const mid = id(c.req.param('id'));
  const r = await db.execute(sql`delete from study_materials where id = ${mid} returning title`);
  if (!r.rows.length) throw notFound();
  await db.execute(sql`insert into audit_logs (user_id, action, entity, entity_id, data) values (${c.get('user').id}, 'material_delete', 'study_materials', ${String(mid)}, ${JSON.stringify(r.rows[0])}::jsonb)`);
  return c.json({ ok: true });
});

admin.get('/jobs', async (c) => c.json((await c.get('db').execute(sql`select j.*, (select count(*) from import_logs l where l.job_id = j.id and l.level in ('warn', 'error')) issues from processing_jobs j order by j.updated_at desc limit 100`)).rows));
admin.get('/jobs/:id/logs', async (c) => c.json((await c.get('db').execute(sql`select * from import_logs where job_id = ${id(c.req.param('id'))} order by id desc limit 200`)).rows));
admin.post('/jobs/:id/retry', async (c) => {
  await c.get('db').execute(sql`update processing_jobs set status = 'queued', error = null, updated_at = now() where id = ${id(c.req.param('id'))} and status in ('failed', 'paused')`);
  return c.json({ ok: true });
});

admin.post('/news', async (c) => {
  const b = z.object({ title: z.string().min(3).max(300), summary: z.string().min(10).max(3000), url: z.string().url().refine((u) => u.startsWith('https://') || u.startsWith('http://')).nullable().optional(),
    source: z.string().min(2).max(120), topic: z.string().min(2).max(120), publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional() }).parse(await c.req.json());
  const r = await c.get('db').execute(sql`insert into financial_news (contest_id, title, summary, url, source, topic, published_at) values (${c.get('contest').id}, ${b.title}, ${b.summary}, ${b.url ?? null}, ${b.source}, ${b.topic}, ${b.publishedAt ?? null}) returning *`);
  return c.json(r.rows[0], 201);
});
admin.delete('/news/:id', async (c) => { await c.get('db').execute(sql`delete from financial_news where id = ${id(c.req.param('id'))}`); return c.json({ ok: true }); });

admin.get('/audit', async (c) => c.json((await c.get('db').execute(sql`select * from audit_logs order by id desc limit 200`)).rows));
admin.get('/errors', async (c) => c.json((await c.get('db').execute(sql`select * from system_errors order by id desc limit 100`)).rows));

/** Exportação completa dos dados educacionais do usuário (backup portátil em JSON). */
admin.get('/export', async (c) => {
  const db = c.get('db'); const u = c.get('user').id;
  const tables = ['profiles', 'user_preferences', 'user_goals', 'question_attempts', 'question_favorites', 'question_comments', 'simulations', 'simulation_sessions', 'flashcard_decks', 'flashcards', 'flashcard_reviews',
    'review_schedule', 'error_notebook', 'memory_performance', 'study_plans', 'study_sessions', 'study_goals', 'user_progress', 'subject_performance', 'topic_performance', 'study_statistics', 'daily_tasks',
    'game_sessions', 'user_achievements', 'user_levels', 'xp_transactions', 'chat_conversations', 'mind_maps', 'study_summaries', 'personal_notes', 'essays'];
  const out: Record<string, unknown> = { exportedAt: new Date().toISOString(), app: 'Projeto Aprovação', version: 1 };
  for (const t of tables) out[t] = (await db.execute(sql`select * from ${sql.identifier(t)} where user_id = ${u}`)).rows;
  out.simulation_answers = (await db.execute(sql`select sa.* from simulation_answers sa join simulation_sessions ss on ss.id = sa.session_id where ss.user_id = ${u}`)).rows;
  out.chat_messages = (await db.execute(sql`select m.* from chat_messages m join chat_conversations cc on cc.id = m.conversation_id where cc.user_id = ${u}`)).rows;
  out.questions_ai_manual = (await db.execute(sql`select q.*, (select json_agg(o) from question_options o where o.question_id = q.id) options, (select row_to_json(k) from answer_keys k where k.question_id = q.id) answer_key from questions q where q.origin <> 'official'`)).rows;
  await db.execute(sql`insert into audit_logs (user_id, action, entity) values (${u}, 'data_export', 'all')`);
  c.header('content-disposition', `attachment; filename="projeto-aprovacao-backup-${todayBR()}.json"`);
  return c.json(out);
});

/* ───────── Usuários convidados (contas de teste/clientes) ─────────
 * As contas são criadas no Neon Auth pelo plugin Admin, usando a sessão do titular (cookie HttpOnly repassado
 * do navegador). O cadastro público continua desativado. O acesso ao app é controlado em user_access. */
async function authAdmin(c: { env: AppEnv['Bindings']; req: { header: (n: string) => string | undefined; url: string } }, action: string, body: Record<string, unknown>) {
  const cookie = c.req.header('cookie');
  if (!cookie) throw new HttpError(401, 'Sessão do administrador não encontrada. Saia e entre novamente.', 'unauthorized');
  const r = await fetch(`${c.env.NEON_AUTH_URL}/admin/${action}`, {
    method: 'POST', headers: { 'content-type': 'application/json', cookie, origin: new URL(c.req.url).origin }, body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({})) as Record<string, unknown> & { message?: string; code?: string };
  if (!r.ok) {
    const msg = String(data.message ?? data.code ?? `HTTP ${r.status}`);
    if (/already exists|USER_ALREADY_EXISTS/i.test(msg)) throw new HttpError(409, 'Já existe uma conta com esse e-mail.', 'conflict');
    if (r.status === 401 || r.status === 403) throw new HttpError(403, 'O Neon Auth recusou a operação: sua conta precisa do papel admin no Neon Auth (já configurado) e de uma sessão recente. Saia e entre novamente.', 'forbidden');
    throw new HttpError(502, `Falha no serviço de login: ${msg}`, 'auth_upstream');
  }
  return data;
}
const accessSchema = z.object({
  name: z.string().trim().min(2).max(80),
  contests: z.array(z.string().min(2).max(80)).max(20).nullable(),
  aiMonthlyLimitBrl: z.number().min(0).max(1000).nullable(),
  notes: z.string().max(500).nullable().optional(),
  features: z.array(z.enum(['voice'])).max(10).optional(),
});

admin.get('/users', async (c) => {
  const r = await c.get('db').execute(sql`select a.email, a.name, a.contests, a.ai_monthly_limit_brl, a.features, a.status, a.notes, a.created_at, u.id user_id, u.last_seen_at,
      (select coalesce(sum(l.cost_brl), 0) from ai_usage_logs l where l.user_id = u.id and l.created_at >= date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo') ai_spent_month,
      (select coalesce(sum(s.minutes), 0) from study_statistics s where s.user_id = u.id and s.day > current_date - 30) minutes_30d,
      (select xp_total from user_levels lv where lv.user_id = u.id) xp
    from user_access a left join users u on u.email = a.email order by a.created_at desc`);
  return c.json(r.rows);
});

admin.post('/users', async (c) => {
  const b = accessSchema.extend({ email: z.string().trim().toLowerCase().email(), password: z.string().min(8).max(72) }).parse(await c.req.json());
  const db = c.get('db');
  if ((c.env.ADMIN_EMAILS ?? '').toLowerCase().split(',').map((x) => x.trim()).includes(b.email)) throw badRequest('Esse e-mail já é o titular da plataforma.');
  const created = await authAdmin(c, 'create-user', { email: b.email, password: b.password, name: b.name, role: 'user' }) as { user?: { id?: string } };
  await db.execute(sql`insert into user_access (email, name, auth_user_id, contests, ai_monthly_limit_brl, features, status, notes)
    values (${b.email}, ${b.name}, ${created.user?.id ?? null}, ${b.contests ? sql`${`{${b.contests.join(',')}}`}::text[]` : sql`null`}, ${b.aiMonthlyLimitBrl}, ${`{${(b.features ?? []).join(',')}}`}::text[], 'active', ${b.notes ?? null})
    on conflict (email) do update set name = excluded.name, auth_user_id = excluded.auth_user_id, contests = excluded.contests, ai_monthly_limit_brl = excluded.ai_monthly_limit_brl, features = excluded.features, status = 'active', updated_at = now()`);
  await db.execute(sql`insert into audit_logs (user_id, action, entity, data) values (${c.get('user').id}, 'user_invited', 'user_access', ${JSON.stringify({ email: b.email, contests: b.contests })}::jsonb)`);
  invalidateAccess(b.email);
  return c.json({ ok: true, email: b.email }, 201);
});

admin.put('/users/:email', async (c) => {
  const email = decodeURIComponent(c.req.param('email')).toLowerCase();
  const b = accessSchema.parse(await c.req.json());
  const r = await c.get('db').execute(sql`update user_access set name = ${b.name}, contests = ${b.contests ? sql`${`{${b.contests.join(',')}}`}::text[]` : sql`null`},
    ai_monthly_limit_brl = ${b.aiMonthlyLimitBrl}, notes = ${b.notes ?? null}, features = ${b.features ? sql`${`{${b.features.join(',')}}`}::text[]` : sql`features`}, updated_at = now() where email = ${email} returning email`);
  if (!r.rows.length) throw notFound('Usuário não encontrado');
  invalidateAccess(email);
  return c.json({ ok: true });
});

/** Suspende/reativa: bloqueia no app (user_access) e no Neon Auth (ban), encerrando as sessões. */
admin.post('/users/:email/status', async (c) => {
  const email = decodeURIComponent(c.req.param('email')).toLowerCase();
  const { active } = z.object({ active: z.boolean() }).parse(await c.req.json());
  const db = c.get('db');
  const row = (await db.execute(sql`select coalesce(a.auth_user_id, u.id) auth_id from user_access a left join users u on u.email = a.email where a.email = ${email}`)).rows[0] as { auth_id: string | null } | undefined;
  if (!row) throw notFound('Usuário não encontrado');
  if (row.auth_id) await authAdmin(c, active ? 'unban-user' : 'ban-user', active ? { userId: row.auth_id } : { userId: row.auth_id, banReason: 'Acesso suspenso pelo administrador' });
  await db.execute(sql`update user_access set status = ${active ? 'active' : 'disabled'}, updated_at = now() where email = ${email}`);
  await db.execute(sql`insert into audit_logs (user_id, action, entity, data) values (${c.get('user').id}, ${active ? 'user_enabled' : 'user_disabled'}, 'user_access', ${JSON.stringify({ email })}::jsonb)`);
  invalidateAccess(email);
  return c.json({ ok: true });
});

admin.post('/users/:email/password', async (c) => {
  const email = decodeURIComponent(c.req.param('email')).toLowerCase();
  const { password } = z.object({ password: z.string().min(8).max(72) }).parse(await c.req.json());
  const row = (await c.get('db').execute(sql`select coalesce(a.auth_user_id, u.id) auth_id from user_access a left join users u on u.email = a.email where a.email = ${email}`)).rows[0] as { auth_id: string | null } | undefined;
  if (!row?.auth_id) throw notFound('Conta de login não encontrada para esse e-mail');
  await authAdmin(c, 'set-user-password', { userId: row.auth_id, newPassword: password });
  return c.json({ ok: true });
});

/** Preço e link de pagamento da conversa por voz (exibidos para quem ainda não tem o recurso). */
admin.get('/billing/voice', async (c) => c.json(((await c.get('db').execute(sql`select value from system_settings where key = 'billing.voice'`)).rows[0] as { value: unknown } | undefined)?.value ?? { price: 19.9, paymentUrl: null, note: null }));
admin.put('/billing/voice', async (c) => {
  const b = z.object({ price: z.number().min(0).max(10000), paymentUrl: z.string().url().max(500).refine((u) => u.startsWith('https://'), 'Use um link https').nullable(), note: z.string().max(300).nullable().optional() }).parse(await c.req.json());
  await c.get('db').execute(sql`insert into system_settings (key, value) values ('billing.voice', ${JSON.stringify({ price: b.price, paymentUrl: b.paymentUrl, note: b.note ?? null })}::jsonb)
    on conflict (key) do update set value = excluded.value, updated_at = now()`);
  return c.json({ ok: true });
});
