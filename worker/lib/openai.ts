/** Cliente mínimo da OpenAI (Responses API + Embeddings) via fetch — sem SDK, para manter o bundle do Worker pequeno. */
import type { Db } from './db';
import { HttpError } from './errors';
import { type AiConfig, costBrl, getAiConfig, reserve, settleAndLog } from './budget';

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

export interface CallCtx { db: Db; apiKey?: string; userId: string | null; feature: string; contestId?: number }

/** Chamada não-streaming com structured output (JSON Schema estrito). */
export async function structured<T>(ctx: CallCtx, opts: { model?: 'chat' | 'cheap'; instructions: string; input: string; schemaName: string; schema: Record<string, unknown>; maxOutputTokens?: number }): Promise<{ data: T; model: string }> {
  const apiKey = key(ctx.apiKey);
  const cfg = await getAiConfig(ctx.db);
  const model = opts.model === 'chat' ? cfg.chatModel : cfg.cheapModel;
  const maxOut = Math.min(opts.maxOutputTokens ?? 4000, 8000);
  const res = await reserve(ctx.db, cfg, maxCost(cfg, model, opts.instructions.length + opts.input.length, maxOut));
  let usage: Usage | undefined; let status = 'error'; let requestId: string | null = null;
  try {
    const r = await fetch(`${API}/responses`, {
      method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model, instructions: opts.instructions, input: opts.input, max_output_tokens: maxOut, store: false,
        reasoning: { effort: 'low' }, text: { format: { type: 'json_schema', name: opts.schemaName, schema: opts.schema, strict: true } },
      }),
    });
    requestId = r.headers.get('x-request-id');
    if (!r.ok) throw new HttpError(502, `Falha na OpenAI (${r.status}). Tente novamente em instantes.`, 'ai_upstream');
    const body = await r.json() as { usage: Usage; output: Array<{ type: string; content?: Array<{ type: string; text?: string }> }>; status: string };
    usage = body.usage;
    const text = body.output.flatMap((o) => o.content ?? []).find((c) => c.type === 'output_text')?.text;
    if (!text) throw new HttpError(502, 'Resposta vazia da IA.', 'ai_empty');
    status = 'ok';
    return { data: JSON.parse(text) as T, model };
  } finally {
    const inTok = usage?.input_tokens ?? 0; const cached = usage?.input_tokens_details?.cached_tokens ?? 0; const outTok = usage?.output_tokens ?? 0;
    const cost = costBrl(cfg, model, inTok, cached, outTok);
    await settleAndLog(ctx.db, res, { userId: ctx.userId, feature: ctx.feature, model, inputTokens: inTok, cachedTokens: cached, outputTokens: outTok, usd: cost.usd, brl: cost.brl, status, requestId });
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
    if (!r.ok) throw new HttpError(502, `Falha nos embeddings (${r.status}).`, 'ai_upstream');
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
  const cfg = await getAiConfig(ctx.db);
  const model = cfg.chatModel;
  const maxOut = opts.maxOutputTokens ?? cfg.maxOutputTokens;
  const inputChars = opts.instructions.length + JSON.stringify(opts.input).length + JSON.stringify(opts.tools).length;
  const res = await reserve(ctx.db, cfg, maxCost(cfg, model, inputChars, maxOut));
  const out: StreamTurnResult = { outputItems: [], text: '', functionCalls: [] };
  let status = 'error'; let requestId: string | null = null;
  try {
    const r = await fetch(`${API}/responses`, {
      method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model, instructions: opts.instructions, input: opts.input, tools: opts.tools, stream: true, store: false,
        max_output_tokens: maxOut, reasoning: { effort: 'low' }, include: ['reasoning.encrypted_content'], parallel_tool_calls: true,
      }),
    });
    requestId = r.headers.get('x-request-id');
    if (!r.ok || !r.body) throw new HttpError(502, `Falha na OpenAI (${r.status}).`, 'ai_upstream');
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
        else if (ev.type === 'response.failed' || ev.type === 'error') throw new HttpError(502, 'A IA não conseguiu concluir a resposta.', 'ai_failed');
      }
    }
    status = 'ok';
    return out;
  } finally {
    const inTok = out.usage?.input_tokens ?? 0; const cached = out.usage?.input_tokens_details?.cached_tokens ?? 0; const outTok = out.usage?.output_tokens ?? 0;
    const cost = costBrl(cfg, model, inTok, cached, outTok);
    await settleAndLog(ctx.db, res, { userId: ctx.userId, feature: ctx.feature, model, inputTokens: inTok, cachedTokens: cached, outputTokens: outTok, usd: cost.usd, brl: cost.brl, status, requestId });
  }
}
