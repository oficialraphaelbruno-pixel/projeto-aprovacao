import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Bot, Save } from 'lucide-react';
import { api, put } from '@/lib/api';
import { Card, PageHeader, Button, Input, Field, Tabs, TabsList, TabsTrigger, TabsContent, PageLoader, Badge, toast } from '@/components/ui';
import { fmtDateTime } from '@/lib/utils';

interface S { monthly_budget_brl: string; usd_brl_rate: string; chat_model: string; cheap_model: string; embedding_model: string; ai_enabled: boolean; max_output_tokens: number; models: Array<{ id: string; purpose: string; input_per_mtok: string; cached_input_per_mtok: string; output_per_mtok: string }> }
const PRESETS = [10, 20, 30, 50, 100];

export default function System() {
  const qc = useQueryClient();
  const s = useQuery({ queryKey: ['ai-settings'], queryFn: () => api<S>('/admin/ai-settings') });
  const audit = useQuery({ queryKey: ['audit'], queryFn: () => api<Array<{ id: number; action: string; entity: string | null; ip: string | null; created_at: string; data: unknown }>>('/admin/audit') });
  const errs = useQuery({ queryKey: ['sys-errors'], queryFn: () => api<Array<{ id: number; route: string; message: string; created_at: string }>>('/admin/errors') });
  const [f, setF] = useState({ monthlyBudgetBrl: 20, usdBrlRate: 5.5, chatModel: '', cheapModel: '', aiEnabled: true, maxOutputTokens: 1800 });
  useEffect(() => { if (s.data) setF({ monthlyBudgetBrl: Number(s.data.monthly_budget_brl), usdBrlRate: Number(s.data.usd_brl_rate), chatModel: s.data.chat_model, cheapModel: s.data.cheap_model, aiEnabled: s.data.ai_enabled, maxOutputTokens: s.data.max_output_tokens }); }, [s.data]);
  const save = useMutation({ mutationFn: () => put('/admin/ai-settings', f), onSuccess: () => { qc.invalidateQueries({ queryKey: ['ai-settings'] }); qc.invalidateQueries({ queryKey: ['ai-budget'] }); toast('Configurações da IA salvas', { tone: 'success' }); } });
  const saveModel = useMutation({ mutationFn: (m: S['models'][number]) => put(`/admin/ai-models/${m.id}`, { inputPerMtok: Number(m.input_per_mtok), cachedInputPerMtok: Number(m.cached_input_per_mtok), outputPerMtok: Number(m.output_per_mtok), purpose: m.purpose }), onSuccess: () => toast('Preço atualizado', { tone: 'success' }) });
  if (s.isLoading) return <PageLoader />;
  return <div>
    <PageHeader icon={ShieldCheck} title="Sistema e segurança" description="Orçamento e modelos da IA, auditoria e erros do sistema." />
    <Tabs defaultValue="ia"><TabsList className="mb-4"><TabsTrigger value="ia">Orçamento da IA</TabsTrigger><TabsTrigger value="auditoria">Auditoria</TabsTrigger><TabsTrigger value="erros">Erros</TabsTrigger></TabsList>
      <TabsContent value="ia"><div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-4"><p className="flex items-center gap-2 font-bold"><Bot className="size-4" />Limite financeiro mensal</p>
          <div className="flex flex-wrap gap-2">{PRESETS.map((v) => <Button key={v} size="sm" variant={f.monthlyBudgetBrl === v ? 'default' : 'outline'} onClick={() => setF({ ...f, monthlyBudgetBrl: v })}>R$ {v}</Button>)}</div>
          <Field label="Valor personalizado (R$)"><Input type="number" min={0} max={5000} value={f.monthlyBudgetBrl} onChange={(e) => setF({ ...f, monthlyBudgetBrl: Number(e.target.value) })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Cotação USD→BRL" hint="Usada para converter o custo"><Input type="number" step={0.01} value={f.usdBrlRate} onChange={(e) => setF({ ...f, usdBrlRate: Number(e.target.value) })} /></Field>
            <Field label="Máx. tokens de saída (chat)"><Input type="number" value={f.maxOutputTokens} onChange={(e) => setF({ ...f, maxOutputTokens: Number(e.target.value) })} /></Field>
            <Field label="Modelo do Mentor"><Input value={f.chatModel} onChange={(e) => setF({ ...f, chatModel: e.target.value })} /></Field><Field label="Modelo econômico"><Input value={f.cheapModel} onChange={(e) => setF({ ...f, cheapModel: e.target.value })} /></Field></div>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.aiEnabled} onChange={(e) => setF({ ...f, aiEnabled: e.target.checked })} className="size-4 accent-emerald-600" />IA habilitada</label>
          <Button onClick={() => save.mutate()} loading={save.isPending}><Save />Salvar</Button></Card>
        <Card className="p-5"><p className="mb-1 font-bold">Preços por modelo (USD / 1M tokens)</p><p className="mb-3 text-xs text-muted">Confira e atualize conforme a página oficial de preços da OpenAI. Usados nas estimativas e no controle de orçamento.</p>
          <div className="space-y-3">{s.data?.models.map((m) => <ModelRow key={m.id} m={m} onSave={(x) => saveModel.mutate(x)} />)}</div></Card>
      </div></TabsContent>
      <TabsContent value="auditoria"><Card className="divide-y divide-border">{audit.data?.map((a) => <div key={a.id} className="flex flex-wrap items-center gap-2 p-3 text-sm"><Badge variant={a.action.includes('failure') ? 'danger' : 'muted'}>{a.action}</Badge><span className="text-muted">{a.entity}</span><span className="text-xs text-muted">{a.ip}</span><span className="ml-auto text-xs text-muted">{fmtDateTime(a.created_at)}</span></div>)}{!audit.data?.length && <p className="p-4 text-sm text-muted">Sem registros.</p>}</Card></TabsContent>
      <TabsContent value="erros"><Card className="divide-y divide-border">{errs.data?.map((e) => <div key={e.id} className="p-3 text-sm"><p className="font-mono text-xs text-muted">{e.route} · {fmtDateTime(e.created_at)}</p><p>{e.message}</p></div>)}{!errs.data?.length && <p className="p-4 text-sm text-muted">Nenhum erro registrado.</p>}</Card></TabsContent>
    </Tabs>
  </div>;
}

function ModelRow({ m, onSave }: { m: S['models'][number]; onSave: (m: S['models'][number]) => void }) {
  const [x, setX] = useState(m);
  return <div className="rounded-xl border border-border p-3"><div className="mb-2 flex items-center gap-2"><b className="text-sm">{m.id}</b><Badge variant="muted">{m.purpose}</Badge></div>
    <div className="grid grid-cols-4 gap-2"><Input aria-label="Entrada" value={x.input_per_mtok} onChange={(e) => setX({ ...x, input_per_mtok: e.target.value })} /><Input aria-label="Entrada em cache" value={x.cached_input_per_mtok} onChange={(e) => setX({ ...x, cached_input_per_mtok: e.target.value })} /><Input aria-label="Saída" value={x.output_per_mtok} onChange={(e) => setX({ ...x, output_per_mtok: e.target.value })} /><Button size="sm" variant="outline" onClick={() => onSave(x)}>Salvar</Button></div>
    <p className="mt-1 text-[11px] text-muted">entrada · entrada em cache · saída</p></div>;
}
