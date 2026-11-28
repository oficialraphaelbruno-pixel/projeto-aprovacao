import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Wallet, Database, Cloud, Bot, AlertTriangle, Info } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Stat, PageLoader, Progress, Badge, Button, ErrorState } from '@/components/ui';
import { SimpleBars } from '@/components/LazyCharts';
import { brl, num, fmtDateTime } from '@/lib/utils';

interface Costs {
  db_bytes: number; neon_limits: { storageBytes: number; computeHoursMonth: number; note: string }; cf_limits: { requestsPerDay: number; cpuMsPerRequest: number; note: string }; cf_requests_today: number; cf_requests_series: Array<{ day: string; value: number }>;
  materials: number; pages: number; chunks: number; embeddings: number; questions: number; flashcards: number; ai_calls_total: number;
  ai_daily: Array<{ day: string; calls: number; input_tokens: number; output_tokens: number; cost_brl: string }>; ai_by_model: Array<{ model: string; calls: number; input_tokens: number; cached_tokens: number; output_tokens: number; cost_usd: string; cost_brl: string }>;
  ai_by_feature: Array<{ feature: string; calls: number; cost_brl: string }>; cost_day: string; cost_week: string; budget: { budgetBrl: number; spentBrl: number; reservedBrl: number; remainingBrl: number; pct: number; aiEnabled: boolean };
  forecastBrl: number; alerts: Array<{ id: number; provider: string; metric: string; threshold: number; period: string; value: number; limit_value: number; created_at: string; acknowledged_at: string | null }>; disclaimer: string;
}
const mb = (b: number) => `${(Number(b) / 1024 / 1024).toFixed(1)} MB`;
const tone = (p: number) => (p >= 0.95 ? 'from-red-600 to-red-500' : p >= 0.85 ? 'from-orange-500 to-red-500' : p >= 0.7 ? 'from-amber-400 to-orange-500' : p >= 0.5 ? 'from-yellow-400 to-amber-500' : undefined);

export default function Costs() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin-costs'], queryFn: () => api<Costs>('/admin/costs') });
  const ack = useMutation({ mutationFn: (id: number) => post(`/admin/alerts/${id}/ack`), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-costs'] }) });
  if (q.isLoading) return <PageLoader />;
  if (q.error) return <ErrorState error={q.error} />;
  const c = q.data!;
  const dbPct = Number(c.db_bytes) / c.neon_limits.storageBytes; const cfPct = Number(c.cf_requests_today) / c.cf_limits.requestsPerDay;
  const open = c.alerts.filter((a) => !a.acknowledged_at);
  return <div>
    <PageHeader icon={Wallet} title="Central de Consumo e Custos" description="Infraestrutura com custo fixo de R$ 0,00 (Cloudflare Free + Neon Free + GitHub Free). Apenas a OpenAI é paga por uso, com teto controlado no backend." />
    <Card className="mb-6 flex gap-3 border-sky-500/30 bg-sky-500/5 p-4 text-sm"><Info className="size-5 shrink-0 text-sky-600" /><p>{c.disclaimer}</p></Card>
    {open.length > 0 && <Card className="mb-6 border-amber-500/40 p-4"><p className="mb-2 flex items-center gap-2 font-bold"><AlertTriangle className="size-4 text-amber-600" />Alertas de consumo</p>
      {open.map((a) => <div key={a.id} className="flex flex-wrap items-center gap-2 border-t border-border py-2 text-sm first:border-0"><Badge variant={a.threshold >= 85 ? 'danger' : 'warning'}>{a.threshold}%</Badge><span>{a.provider} · {a.metric} · {a.period}</span><span className="text-muted">{fmtDateTime(a.created_at)}</span><Button size="sm" variant="ghost" className="ml-auto" onClick={() => ack.mutate(a.id)}>Ciente</Button></div>)}</Card>}
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="IA no mês" value={brl(c.budget.spentBrl)} hint={`de ${brl(c.budget.budgetBrl)} · projeção ${brl(c.forecastBrl)}`} icon={Bot} tone={c.budget.pct > 0.85 ? 'danger' : 'default'} />
      <Stat label="IA hoje / 7 dias" value={brl(c.cost_day, 4)} hint={`Semana: ${brl(c.cost_week, 4)}`} icon={Bot} />
      <Stat label="Banco (Neon)" value={mb(c.db_bytes)} hint={`de ${mb(c.neon_limits.storageBytes)} no plano Free`} icon={Database} tone={dbPct > 0.85 ? 'danger' : 'success'} />
      <Stat label="Requisições API hoje" value={num(c.cf_requests_today)} hint={`limite Free: ${num(c.cf_limits.requestsPerDay)}/dia`} icon={Cloud} />
    </div>
    <div className="mb-6 grid gap-6 lg:grid-cols-3">
      {[{ label: 'Orçamento da OpenAI (mês)', pct: c.budget.pct, detail: `${brl(c.budget.spentBrl)} gastos · ${brl(c.budget.reservedBrl, 4)} reservados · ${brl(c.budget.remainingBrl)} disponíveis` },
        { label: 'Armazenamento Neon', pct: dbPct, detail: `${mb(c.db_bytes)} / ${mb(c.neon_limits.storageBytes)}` },
        { label: 'Requisições Cloudflare (dia)', pct: cfPct, detail: `${num(c.cf_requests_today)} / ${num(c.cf_limits.requestsPerDay)} (contador do app)` }].map((x) => <Card key={x.label} className="p-5">
        <div className="flex justify-between text-sm font-semibold"><span>{x.label}</span><span>{(x.pct * 100).toFixed(1)}%</span></div><Progress value={x.pct * 100} className="mt-2 h-3" barClassName={tone(x.pct)} />
        <p className="mt-2 text-xs text-muted">{x.detail}</p><div className="mt-2 flex gap-1">{[50, 70, 85, 95].map((t) => <Badge key={t} variant={x.pct * 100 >= t ? 'warning' : 'muted'}>{t}%</Badge>)}</div></Card>)}
    </div>
    <div className="mb-6 grid gap-6 lg:grid-cols-2">
      <Card className="p-5"><p className="mb-3 font-bold">Custo diário da IA (R$)</p>{c.ai_daily.length ? <SimpleBars data={c.ai_daily.map((d) => ({ label: d.day.slice(5), value: Number(d.cost_brl) }))} /> : <p className="text-sm text-muted">Nenhuma chamada nos últimos 30 dias.</p>}</Card>
      <Card className="p-5"><p className="mb-3 font-bold">Requisições à API por dia</p>{c.cf_requests_series.length ? <SimpleBars data={c.cf_requests_series.map((d) => ({ label: d.day.slice(5), value: Number(d.value) }))} color="#2a3bd1" /> : <p className="text-sm text-muted">Sem dados.</p>}</Card>
    </div>
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5"><p className="mb-3 font-bold">Custo por modelo (mês)</p><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs text-muted"><tr><th className="pb-2">Modelo</th><th>Chamadas</th><th>Entrada</th><th>Saída</th><th className="text-right">Custo</th></tr></thead>
        <tbody>{c.ai_by_model.map((m) => <tr key={m.model} className="border-t border-border"><td className="py-2 font-medium">{m.model}</td><td>{num(m.calls)}</td><td>{num(m.input_tokens)}</td><td>{num(m.output_tokens)}</td><td className="text-right">{brl(m.cost_brl, 4)}</td></tr>)}</tbody></table>{!c.ai_by_model.length && <p className="text-sm text-muted">Sem uso no mês.</p>}</div></Card>
      <Card className="p-5"><p className="mb-3 font-bold">Base de conhecimento</p>{[['PDFs/materiais', c.materials], ['Páginas extraídas', c.pages], ['Trechos indexados', c.chunks], ['Embeddings', c.embeddings], ['Questões', c.questions], ['Flashcards', c.flashcards], ['Chamadas à OpenAI (total)', c.ai_calls_total]].map(([l, v]) => <div key={String(l)} className="flex justify-between border-b border-border py-1.5 text-sm last:border-0"><span className="text-muted">{l}</span><b>{num(Number(v))}</b></div>)}
        <p className="mt-3 text-xs text-muted">Bloqueio preventivo: ao atingir o orçamento, novas gerações de IA são recusadas antes da chamada; o restante da plataforma segue funcionando.</p></Card>
    </div>
  </div>;
}
