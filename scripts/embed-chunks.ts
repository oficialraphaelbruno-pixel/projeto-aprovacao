/**
 * Gera embeddings (OpenAI text-embedding-3-small, 1536 dim) para trechos ainda sem vetor. Local, em lotes, retomável.
 * Respeita o orçamento mensal do app (mesmo livro-razão usado pelo Worker).
 * Uso: npm run embed -- [--limit 2000] [--dry-run]
 */
import 'dotenv/config';
import { getScriptSql } from './lib/db';

const sql = getScriptSql();
const LIMIT = Number(process.argv[process.argv.indexOf('--limit') + 1]) || 100000;
const DRY = process.argv.includes('--dry-run');
const key = process.env.OPENAI_API_KEY;
const s = (await sql`select s.embedding_model, s.usd_brl_rate, s.monthly_budget_brl, s.ai_enabled, m.input_per_mtok from ai_settings s left join ai_models m on m.id = s.embedding_model where s.id = 1`)[0];
const pending = await sql`select count(*) n, coalesce(sum(token_count), 0) tokens from document_chunks c where not exists (select 1 from document_embeddings e where e.chunk_id = c.id)`;
const estUsd = (Number(pending[0].tokens) * Number(s.input_per_mtok ?? 0.02)) / 1e6;
console.log(`Trechos sem embedding: ${pending[0].n} (~${pending[0].tokens} tokens) · custo estimado: US$ ${estUsd.toFixed(4)} ≈ R$ ${(estUsd * Number(s.usd_brl_rate)).toFixed(4)}`);
if (DRY) process.exit(0);
if (!key) { console.error('Defina OPENAI_API_KEY no .env para gerar embeddings.'); process.exit(1); }
if (!s.ai_enabled) { console.error('IA desativada no painel.'); process.exit(1); }
const month = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);
let done = 0;
while (done < LIMIT) {
  const rows = await sql`select c.id, c.content, c.material_id from document_chunks c where not exists (select 1 from document_embeddings e where e.chunk_id = c.id) order by c.id limit 96`;
  if (!rows.length) break;
  const r = await fetch('https://api.openai.com/v1/embeddings', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ model: s.embedding_model, input: rows.map((x) => String(x.content).slice(0, 8000)) }) });
  if (!r.ok) { console.error(`Falha OpenAI ${r.status}: ${(await r.text()).slice(0, 300)}`); process.exit(1); }
  const body = await r.json() as { data: Array<{ embedding: number[] }>; usage: { prompt_tokens: number } };
  const usd = (body.usage.prompt_tokens * Number(s.input_per_mtok ?? 0.02)) / 1e6; const brl = usd * Number(s.usd_brl_rate);
  await sql`insert into ai_budget_ledger (month) values (${month}) on conflict do nothing`;
  const ok = await sql`update ai_budget_ledger set spent_brl = spent_brl + ${brl}, updated_at = now() where month = ${month} and spent_brl + reserved_brl + ${brl} <= ${s.monthly_budget_brl} returning 1`;
  if (!ok.length) { console.error('Orçamento mensal de IA atingido — interrompido (retome no próximo mês ou ajuste o limite no painel).'); process.exit(2); }
  for (let i = 0; i < rows.length; i++) await sql`insert into document_embeddings (chunk_id, model, embedding) values (${rows[i].id}, ${s.embedding_model}, ${JSON.stringify(body.data[i].embedding)}::vector) on conflict do nothing`;
  await sql`insert into ai_usage_logs (feature, model, input_tokens, cost_usd, cost_brl, status) values ('ingest:embedding', ${s.embedding_model}, ${body.usage.prompt_tokens}, ${usd}, ${brl}, 'ok')`;
  done += rows.length; process.stdout.write(`\r${done} trechos vetorizados`);
}
await sql`update study_materials m set status = 'ready' where status = 'chunked' and not exists (select 1 from document_chunks c where c.material_id = m.id and not exists (select 1 from document_embeddings e where e.chunk_id = c.id))`;
await sql`update processing_jobs j set status = 'done', progress = total, updated_at = now() where kind = 'embeddings' and status <> 'done' and exists (select 1 from study_materials m where m.id = j.material_id and m.status = 'ready')`;
console.log('\nConcluído.');
