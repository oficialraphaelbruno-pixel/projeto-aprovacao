/**
 * Orçamento mensal da OpenAI controlado no backend (não depende dos alertas da OpenAI).
 * Fluxo: estimar custo máximo → reservar atomicamente → chamar API → liquidar com o uso real.
 * A reserva atômica impede que requisições simultâneas ultrapassem o limite.
 */
import { sql } from 'drizzle-orm';
import type { Db } from './db';
import { monthBR } from './dates';
import { HttpError } from './errors';

export interface AiConfig {
  monthlyBudgetBrl: number; usdBrlRate: number; chatModel: string; cheapModel: string; embeddingModel: string;
  aiEnabled: boolean; maxOutputTokens: number; prices: Record<string, { in: number; cached: number; out: number }>;
}

let cfgCache: { at: number; cfg: AiConfig } | null = null;
export const clearAiConfigCache = () => { cfgCache = null; };
export async function getAiConfig(db: Db, fresh = false): Promise<AiConfig> {
  if (!fresh && cfgCache && Date.now() - cfgCache.at < 60_000) return cfgCache.cfg;
  const r = await db.execute(sql`select s.*, coalesce((select json_object_agg(id, json_build_object('in', input_per_mtok, 'cached', cached_input_per_mtok, 'out', output_per_mtok)) from ai_models), '{}'::json) prices from ai_settings s where id = 1`);
  const s = r.rows[0] as Record<string, unknown>;
  const prices: AiConfig['prices'] = {};
  for (const [k, v] of Object.entries((s.prices ?? {}) as Record<string, { in: string; cached: string; out: string }>)) prices[k] = { in: Number(v.in), cached: Number(v.cached), out: Number(v.out) };
  const cfg: AiConfig = {
    monthlyBudgetBrl: Number(s.monthly_budget_brl), usdBrlRate: Number(s.usd_brl_rate), chatModel: String(s.chat_model),
    cheapModel: String(s.cheap_model), embeddingModel: String(s.embedding_model), aiEnabled: Boolean(s.ai_enabled),
    maxOutputTokens: Number(s.max_output_tokens), prices,
  };
  cfgCache = { at: Date.now(), cfg };
  return cfg;
}
export function invalidateAiConfig() { cfgCache = null; }

export function costBrl(cfg: AiConfig, model: string, inTok: number, cachedTok: number, outTok: number) {
  const p = cfg.prices[model] ?? { in: 2, cached: 0.5, out: 8 }; // modelo desconhecido: estimativa conservadora
  const usd = ((inTok - cachedTok) * p.in + cachedTok * p.cached + outTok * p.out) / 1_000_000;
  return { usd, brl: usd * cfg.usdBrlRate };
}
export const estimateTokens = (text: string) => Math.ceil(text.length / 3.2);

export async function reserve(db: Db, cfg: AiConfig, amountBrl: number) {
  if (!cfg.aiEnabled) throw new HttpError(503, 'A IA está desativada no painel. Os demais recursos seguem funcionando.', 'ai_disabled');
  const month = monthBR();
  // Uma única instrução atômica (upsert condicional): economiza subrequisições no Workers Free e evita corrida entre requisições.
  const r = await db.execute(sql`insert into ai_budget_ledger (month, reserved_brl) select ${month}, ${amountBrl} where ${amountBrl} <= ${cfg.monthlyBudgetBrl}
    on conflict (month) do update set reserved_brl = ai_budget_ledger.reserved_brl + excluded.reserved_brl, updated_at = now()
    where ai_budget_ledger.spent_brl + ai_budget_ledger.reserved_brl + excluded.reserved_brl <= ${cfg.monthlyBudgetBrl} returning month`);
  if (!r.rows.length) throw new HttpError(402, 'Orçamento mensal de IA atingido. Flashcards, jogos, questões, simulados, revisões e biblioteca continuam funcionando normalmente.', 'budget_exceeded');
  return { month, amountBrl };
}

/** Liquida a reserva com o custo real e registra o uso — tudo em uma única instrução SQL. */
export async function settleAndLog(db: Db, res: { month: string; amountBrl: number }, entry: { userId: string | null; feature: string; model: string; inputTokens: number; cachedTokens: number; outputTokens: number; usd: number; brl: number; status: string; requestId?: string | null; errorMessage?: string | null }) {
  await db.execute(sql`with s as (
      update ai_budget_ledger set reserved_brl = greatest(0, reserved_brl - ${res.amountBrl}), spent_brl = spent_brl + ${entry.brl}, updated_at = now() where month = ${res.month} returning 1
    ), l as (
      insert into ai_usage_logs (user_id, feature, model, input_tokens, cached_tokens, output_tokens, cost_usd, cost_brl, status, request_id, error_message)
      values (${entry.userId}, ${entry.feature}, ${entry.model}, ${entry.inputTokens}, ${entry.cachedTokens}, ${entry.outputTokens}, ${entry.usd}, ${entry.brl}, ${entry.status}, ${entry.requestId ?? null}, ${entry.errorMessage?.slice(0, 500) ?? null}) returning 1
    )
    insert into resource_usage (provider, metric, day, value) values ('openai', 'calls', current_date, 1)
    on conflict (provider, metric, day) do update set value = resource_usage.value + 1`);
}

export async function budgetStatus(db: Db) {
  const cfg = await getAiConfig(db, true);
  const r = await db.execute(sql`select spent_brl, reserved_brl from ai_budget_ledger where month = ${monthBR()}`);
  const row = (r.rows[0] ?? { spent_brl: 0, reserved_brl: 0 }) as { spent_brl: string; reserved_brl: string };
  const spent = Number(row.spent_brl);
  return { month: monthBR(), budgetBrl: cfg.monthlyBudgetBrl, spentBrl: spent, reservedBrl: Number(row.reserved_brl), remainingBrl: Math.max(0, cfg.monthlyBudgetBrl - spent), pct: cfg.monthlyBudgetBrl ? spent / cfg.monthlyBudgetBrl : 1, aiEnabled: cfg.aiEnabled };
}
