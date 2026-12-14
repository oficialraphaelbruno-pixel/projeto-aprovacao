/** Cliente mínimo da OpenAI (Responses API + Embeddings) via fetch — sem SDK, para manter o bundle do Worker pequeno. */
import type { Db } from './db';
import { HttpError } from './errors';
import { sql } from 'drizzle-orm';
import { type AiConfig, clearAiConfigCache, costBrl, getAiConfig, reserve, settleAndLog } from './budget';

const API = 'https://api.openai.com/v1';

export interface Usage { input_tokens: number; output_tokens: number; input_tokens_details?: { cached_tokens?: number } }
export type InputItem = Record<string, unknown>;
export interface FunctionTool { type: 'function'; name: string; description: string; parameters: Record<string, unknown>; strict?: boolean }

function key(apiKey?: string) {
  if (!apiKey) throw new HttpError(503, 'OPENAI_API_KEY não configurada. Recursos sem IA seguem disponíveis.', 'ai_unconfigured');
  return apiKey;
}

/** Estimativa conservadora do custo máximo antes da chamada (entrada estimada + teto de saída). */
function maxCost(cfg: AiConfig, model: string, inputChars: number, maxOut: number) {
  return costBrl(cfg, model, Math.ceil(inputChars / 3.2), 0, maxOut).brl * 1.15 + 0.0005;
}

export interface CallCtx { db: Db; apiKey?: string; userId: string | null; feature: string; contestId?: number; aiLimitBrl?: number | null }

/** Teto mensal de IA por usuário (convidados/clientes). O titular não tem teto individual — só o orçamento geral. */
export async function assertUserQuota(ctx: CallCtx) {
  if (ctx.aiLimitBrl == null || !ctx.userId) return;
  const r = await ctx.db.execute(sql`select coalesce(sum(cost_brl), 0) spent from ai_usage_logs
    where user_id = ${ctx.userId} and created_at >= date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'`);
  const spent = Number((r.rows[0] as { spent: string }).spent);
  if (spent >= ctx.aiLimitBrl) throw new HttpError(429, `Você atingiu o limite mensal de IA da sua conta (R$ ${ctx.aiLimitBrl.toFixed(2).replace('.', ',')}). Os recursos sem IA continuam funcionando.`, 'ai_user_quota');
}


/* ───────── Modelos: erro detalhado e troca automática quando o modelo configurado não existe na conta ───────── */

/** Modelos de raciocínio (GPT-5, série o) aceitam `reasoning`; os demais rejeitam o parâmetro. */
export const isReasoningModel = (m: string) => /^(gpt-5|o\d)/.test(m);

export interface UpstreamError { status: number; code: string | null; message: string }
async function readError(r: Response): Promise<UpstreamError> {
  let code: string | null = null; let message = `HTTP ${r.status}`;
  try {
    const b = await r.json() as { error?: { message?: string; code?: string | null; type?: string } };
    code = b.error?.code ?? b.error?.type ?? null; message = b.error?.message ?? message;
  } catch { /* corpo não-JSON */ }
  return { status: r.status, code, message: message.slice(0, 400) };
}
const isModelMissing = (e: UpstreamError) => e.code === 'model_not_found' || (e.status === 404 && /model/i.test(e.message));

let modelsCache: { at: number; ids: string[] } | null = null;
async function listModels(apiKey: string): Promise<string[]> {
  if (modelsCache && Date.now() - modelsCache.at < 3_600_000) return modelsCache.ids;
  const r = await fetch(`${API}/models`, { headers: { authorization: `Bearer ${apiKey}` } });
  if (!r.ok) return [];
  const ids = ((await r.json()) as { data?: Array<{ id: string }> }).data?.map((m) => m.id) ?? [];
  modelsCache = { at: Date.now(), ids };
  return ids;
}

/**
 * Escolhe o melhor modelo de texto disponível na conta para a faixa pedida (algorítmico).
 * cheap: prefere “nano”, depois “mini”; chat: prefere “mini”, depois o modelo base. Dentro da faixa, a versão mais nova.
 */
export function pickModel(ids: string[], tier: 'chat' | 'cheap', exclude: string[] = []): string | null {
  const ok = ids.filter((id) => /^gpt-\d/.test(id) && !exclude.includes(id)
    && !/(audio|realtime|transcribe|tts|image|search|codex|instruct|chat-latest|preview|oss|-\d{4}-\d{2}-\d{2}$)/.test(id));
  const kind = (id: string) => (/-nano$/.test(id) ? 'nano' : /-mini$/.test(id) ? 'mini' : /^gpt-[\d.]+o?$/.test(id) ? 'base' : 'other');
  const order = tier === 'cheap' ? ['nano', 'mini', 'base'] : ['mini', 'base', 'nano'];
  const version = (id: string) => { const m = id.match(/^gpt-(\d+(?:\.\d+)?)(o?)/); return m ? Number(m[1]) + (m[2] ? 0.05 : 0) : 0; };
  for (const k of order) {
    const c = ok.filter((id) => kind(id) === k).sort((a, b) => version(b) - version(a));
    if (c.length) return c[0];
  }
  return null;
}

/**
 * POST /responses com o modelo configurado. Se a OpenAI disser que o modelo não existe/não está liberado para a chave,
 * consulta /models, troca para o melhor equivalente disponível (gravando em ai_settings) e tenta mais uma vez.
 */
async function postResponses(ctx: CallCtx, apiKey: string, tier: 'chat' | 'cheap', initial: string, body: (model: string) => Record<string, unknown>): Promise<{ r: Response; model: string; requestId: string | null }> {
  let model = initial;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await fetch(`${API}/responses`, { method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' }, body: JSON.stringify(body(model)) });
    const requestId = r.headers.get('x-request-id');
    if (r.ok) return { r, model, requestId };
    const err = await readError(r);
    console.error('openai_error', JSON.stringify({ feature: ctx.feature, model, ...err, requestId }));
    if (attempt === 0 && isModelMissing(err)) {
      const next = pickModel(await listModels(apiKey), tier, [model]);
      if (next) {
        await ctx.db.execute(tier === 'chat' ? sql`update ai_settings set chat_model = ${next} where id = 1` : sql`update ai_settings set cheap_model = ${next} where id = 1`);
        clearAiConfigCache();
        console.warn('openai_model_switched', JSON.stringify({ tier, from: model, to: next }));
        model = next;
        continue;
      }
      throw new UpstreamHttpError(`O modelo de IA “${model}” não está disponível na sua conta da OpenAI e nenhum modelo equivalente foi encontrado. Verifique a chave/projeto na OpenAI.`, err, requestId);
    }
    if (err.status === 401) throw new UpstreamHttpError('A chave da OpenAI foi recusada (401). Verifique OPENAI_API_KEY no Cloudflare.', err, requestId);
    if (err.status === 429) throw new UpstreamHttpError('A OpenAI recusou por limite de uso ou falta de créditos (429). Verifique o saldo da conta na OpenAI.', err, requestId);
    throw new UpstreamHttpError(`Falha na OpenAI (${err.status}): ${err.message}`, err, requestId);
  }
  throw new HttpError(502, 'Falha na OpenAI.', 'ai_upstream');
}

/** Erro da OpenAI com detalhes para o log de uso. */
export class UpstreamHttpError extends HttpError {
  constructor(message: string, public upstream: UpstreamError, public requestId: string | null) { super(502, message, 'ai_upstream'); }
}
const errText = (e: unknown) => (e instanceof UpstreamHttpError ? `${e.upstream.status} ${e.upstream.code ?? ''} ${e.upstream.message}`.trim() : e instanceof Error ? e.message : String(e));

/** Chamada não-streaming com structured output (JSON Schema estrito). */
export async function structured<T>(ctx: CallCtx, opts: { model?: 'chat' | 'cheap'; instructions: string; input: string; schemaName: string; schema: Record<string, unknown>; maxOutputTokens?: number }): Promise<{ data: T; model: string }> {
  const apiKey = key(ctx.apiKey);
  await assertUserQuota(ctx);
  const cfg = await getAiConfig(ctx.db);
  const tier = opts.model === 'chat' ? 'chat' : 'cheap';
  let model = tier === 'chat' ? cfg.chatModel : cfg.cheapModel;
  const maxOut = Math.min(opts.maxOutputTokens ?? 4000, 8000);
  const res = await reserve(ctx.db, cfg, maxCost(cfg, model, opts.instructions.length + opts.input.length, maxOut));
  let usage: Usage | undefined; let status = 'error'; let requestId: string | null = null; let errorMessage: string | null = null;
  try {
    const call = await postResponses(ctx, apiKey, tier, model, (m) => ({
      model: m, instructions: opts.instructions, input: opts.input, max_output_tokens: maxOut, store: false,
      ...(isReasoningModel(m) ? { reasoning: { effort: 'low' } } : {}),
      text: { format: { type: 'json_schema', name: opts.schemaName, schema: opts.schema, strict: true } },
    }));
    model = call.model; requestId = call.requestId;
    const body = await call.r.json() as { usage: Usage; output: Array<{ type: string; content?: Array<{ type: string; text?: string }> }>; status: string; incomplete_details?: { reason?: string } };
    usage = body.usage;
    const text = body.output.flatMap((o) => o.content ?? []).find((c) => c.type === 'output_text')?.text;
    if (!text) throw new HttpError(502, body.status === 'incomplete' ? `A IA interrompeu a resposta (${body.incomplete_details?.reason ?? 'incompleta'}). Tente um tema mais específico.` : 'Resposta vazia da IA.', 'ai_empty');
    let data: T;
    try { data = JSON.parse(text) as T; } catch { throw new HttpError(502, 'A IA devolveu uma resposta incompleta. Tente novamente.', 'ai_invalid'); }
    status = 'ok';
    return { data, model };
  } catch (e) {
    errorMessage = errText(e);
    if (e instanceof UpstreamHttpError) requestId = e.requestId;
    throw e;
  } finally {
    const inTok = usage?.input_tokens ?? 0; const cached = usage?.input_tokens_details?.cached_tokens ?? 0; const outTok = usage?.output_tokens ?? 0;
    const cost = costBrl(cfg, model, inTok, cached, outTok);
    await settleAndLog(ctx.db, res, { userId: ctx.userId, feature: ctx.feature, model, inputTokens: inTok, cachedTokens: cached, outputTokens: outTok, usd: cost.usd, brl: cost.brl, status, requestId, errorMessage });
  }
}

/** Embeddings em lote (usado na busca vetorial; ingestão em massa é feita pelo script local). */
export async function embed(ctx: CallCtx, inputs: string[]): Promise<number[][]> {
  const apiKey = key(ctx.apiKey);
  const cfg = await getAiConfig(ctx.db);
  const model = cfg.embeddingModel;
  const res = await reserve(ctx.db, cfg, maxCost(cfg, model, inputs.join(' ').length, 0));
  let tokens = 0; let status = 'error';
  try {
    const r = await fetch(`${API}/embeddings`, { method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' }, body: JSON.stringify({ model, input: inputs }) });
    if (!r.ok) { const err = await readError(r); console.error('openai_error', JSON.stringify({ feature: ctx.feature, model, ...err })); throw new UpstreamHttpError(`Falha nos embeddings (${err.status}): ${err.message}`, err, null); }
    const body = await r.json() as { data: Array<{ embedding: number[] }>; usage: { prompt_tokens: number } };
    tokens = body.usage.prompt_tokens; status = 'ok';
    return body.data.map((d) => d.embedding);
  } finally {
    const cost = costBrl(cfg, model, tokens, 0, 0);
    await settleAndLog(ctx.db, res, { userId: ctx.userId, feature: `${ctx.feature}:embedding`, model, inputTokens: tokens, cachedTokens: 0, outputTokens: 0, usd: cost.usd, brl: cost.brl, status });
  }
}

export interface StreamTurnResult { outputItems: InputItem[]; text: string; functionCalls: Array<{ call_id: string; name: string; arguments: string }>; usage?: Usage }

/** Uma rodada de streaming da Responses API; repassa deltas de texto via onDelta. */
export async function streamTurn(ctx: CallCtx, opts: { instructions: string; input: InputItem[]; tools: FunctionTool[]; onDelta: (t: string) => void | Promise<void>; maxOutputTokens?: number }): Promise<StreamTurnResult> {
  const apiKey = key(ctx.apiKey);
  await assertUserQuota(ctx);
  const cfg = await getAiConfig(ctx.db);
  let model = cfg.chatModel;
  const maxOut = opts.maxOutputTokens ?? cfg.maxOutputTokens;
  const inputChars = opts.instructions.length + JSON.stringify(opts.input).length + JSON.stringify(opts.tools).length;
  const res = await reserve(ctx.db, cfg, maxCost(cfg, model, inputChars, maxOut));
  const out: StreamTurnResult = { outputItems: [], text: '', functionCalls: [] };
  let status = 'error'; let requestId: string | null = null; let errorMessage: string | null = null;
  try {
    const call = await postResponses(ctx, apiKey, 'chat', model, (m) => ({
      model: m, instructions: opts.instructions, input: opts.input, tools: opts.tools, stream: true, store: false, max_output_tokens: maxOut, parallel_tool_calls: true,
      ...(isReasoningModel(m) ? { reasoning: { effort: 'low' }, include: ['reasoning.encrypted_content'] } : {}),
    }));
    model = call.model; requestId = call.requestId;
    const r = call.r;
    if (!r.body) throw new HttpError(502, 'Falha na OpenAI (sem corpo de resposta).', 'ai_upstream');
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += value;
      let idx;
      while ((idx = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, idx); buf = buf.slice(idx + 2);
        const data = chunk.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
        if (!data || data === '[DONE]') continue;
        const ev = JSON.parse(data) as { type: string; delta?: string; item?: InputItem & { type: string; call_id?: string; name?: string; arguments?: string }; response?: { usage?: Usage; error?: { message?: string } } };
        if (ev.type === 'response.output_text.delta' && ev.delta) { out.text += ev.delta; await opts.onDelta(ev.delta); }
        else if (ev.type === 'response.output_item.done' && ev.item) {
          out.outputItems.push(ev.item);
          if (ev.item.type === 'function_call') out.functionCalls.push({ call_id: ev.item.call_id!, name: ev.item.name!, arguments: ev.item.arguments ?? '{}' });
        } else if (ev.type === 'response.completed' || ev.type === 'response.incomplete') out.usage = ev.response?.usage;
        else if (ev.type === 'response.failed' || ev.type === 'error') throw new HttpError(502, `A IA não conseguiu concluir a resposta${ev.response?.error?.message ? `: ${ev.response.error.message}` : ''}.`, 'ai_failed');
      }
    }
    status = 'ok';
    return out;
  } catch (e) {
    errorMessage = errText(e);
    if (e instanceof UpstreamHttpError) requestId = e.requestId;
    throw e;
  } finally {
    const inTok = out.usage?.input_tokens ?? 0; const cached = out.usage?.input_tokens_details?.cached_tokens ?? 0; const outTok = out.usage?.output_tokens ?? 0;
    const cost = costBrl(cfg, model, inTok, cached, outTok);
    await settleAndLog(ctx.db, res, { userId: ctx.userId, feature: ctx.feature, model, inputTokens: inTok, cachedTokens: cached, outputTokens: outTok, usd: cost.usd, brl: cost.brl, status, requestId, errorMessage });
  }
}

/**
 * Transcrição de fala (desafio de pronúncia). Custo estimado pela duração: ~US$ 0,003/min (gpt-4o-mini-transcribe).
 * O áudio não é guardado. A nota é calculada depois, algoritmicamente, comparando com a frase-alvo.
 */
const TRANSCRIBE_MODELS = ['gpt-4o-mini-transcribe', 'whisper-1'];
const TRANSCRIBE_USD_PER_MIN = 0.003;
export async function transcribe(ctx: CallCtx, audio: Blob, seconds: number, language = 'en'): Promise<{ text: string; model: string }> {
  const apiKey = key(ctx.apiKey);
  await assertUserQuota(ctx);
  const cfg = await getAiConfig(ctx.db);
  const secs = Math.max(1, Math.min(60, seconds));
  const usd = (secs / 60) * TRANSCRIBE_USD_PER_MIN;
  const res = await reserve(ctx.db, cfg, usd * cfg.usdBrlRate * 1.2 + 0.0005);
  let status = 'error'; let model = TRANSCRIBE_MODELS[0]; let requestId: string | null = null; let errorMessage: string | null = null;
  try {
    for (let i = 0; i < TRANSCRIBE_MODELS.length; i++) {
      model = TRANSCRIBE_MODELS[i];
      const form = new FormData();
      form.append('file', audio, audio.type.includes('mp4') ? 'audio.mp4' : audio.type.includes('ogg') ? 'audio.ogg' : 'audio.webm');
      form.append('model', model); form.append('language', language); form.append('response_format', 'json');
      const r = await fetch(`${API}/audio/transcriptions`, { method: 'POST', headers: { authorization: `Bearer ${apiKey}` }, body: form });
      requestId = r.headers.get('x-request-id');
      if (r.ok) { const b = await r.json() as { text?: string }; status = 'ok'; return { text: (b.text ?? '').trim(), model }; }
      const err = await readError(r);
      console.error('openai_error', JSON.stringify({ feature: ctx.feature, model, ...err, requestId }));
      if (isModelMissing(err) && i + 1 < TRANSCRIBE_MODELS.length) continue;
      if (err.status === 429) throw new UpstreamHttpError('A OpenAI recusou por limite de uso ou falta de créditos (429).', err, requestId);
      throw new UpstreamHttpError(`Falha na transcrição (${err.status}): ${err.message}`, err, requestId);
    }
    throw new HttpError(502, 'Nenhum modelo de transcrição disponível.', 'ai_upstream');
  } catch (e) { errorMessage = errText(e); throw e; } finally {
    const brl = status === 'ok' ? usd * cfg.usdBrlRate : 0;
    await settleAndLog(ctx.db, res, { userId: ctx.userId, feature: ctx.feature, model, inputTokens: Math.round(secs), cachedTokens: 0, outputTokens: 0, usd: status === 'ok' ? usd : 0, brl, status, requestId, errorMessage });
  }
}
