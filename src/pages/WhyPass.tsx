import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, Plus, Trash2, CheckCircle2, Target, Wallet, Briefcase, Sparkles } from 'lucide-react';
import { api, post, put, del } from '@/lib/api';
import { Card, PageHeader, Button, Input, Textarea, Field, Select, EmptyState, PageLoader, Badge } from '@/components/ui';
import { brl, fmtDate } from '@/lib/utils';

interface Goal { id: number; kind: 'why' | 'financial' | 'personal' | 'career'; title: string; description: string | null; target_value: string | null; target_date: string | null; achieved_at: string | null }
const KINDS = { why: { label: 'Meu porquê', icon: Heart, color: 'text-rose-500' }, financial: { label: 'Objetivo financeiro', icon: Wallet, color: 'text-emerald-600' }, personal: { label: 'Objetivo pessoal', icon: Sparkles, color: 'text-sky-600' }, career: { label: 'Carreira', icon: Briefcase, color: 'text-amber-600' } };

export default function WhyPass() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['goals'], queryFn: () => api<Goal[]>('/goals') });
  const [f, setF] = useState({ kind: 'why' as Goal['kind'], title: '', description: '', targetValue: '', targetDate: '' });
  const inv = () => { qc.invalidateQueries({ queryKey: ['goals'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); };
  const add = useMutation({ mutationFn: () => post('/goals', { kind: f.kind, title: f.title, description: f.description || null, targetValue: f.targetValue ? Number(f.targetValue) : null, targetDate: f.targetDate || null }), onSuccess: () => { setF({ ...f, title: '', description: '', targetValue: '', targetDate: '' }); inv(); } });
  const toggle = useMutation({ mutationFn: (g: Goal) => put(`/goals/${g.id}`, { achieved: !g.achieved_at }), onSuccess: inv });
  const rm = useMutation({ mutationFn: (id: number) => del(`/goals/${id}`), onSuccess: inv });
  return <div>
    <PageHeader icon={Heart} title="Por que eu quero passar?" description="Registre seus motivos e objetivos. Eles aparecem no seu dashboard para lembrar o que está em jogo nos dias difíceis." />
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <Card className="h-fit p-5"><p className="mb-4 flex items-center gap-2 font-bold"><Target className="size-4" />Novo motivo ou objetivo</p>
        <div className="space-y-3">
          <Field label="Tipo"><Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Goal['kind'] })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select></Field>
          <Field label="Título"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={f.kind === 'financial' ? 'Ex.: Montar minha reserva de emergência' : 'Ex.: Dar mais tranquilidade para minha família'} /></Field>
          <Field label="Detalhes"><Textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          {f.kind === 'financial' && <Field label="Valor-alvo (R$)"><Input inputMode="decimal" value={f.targetValue} onChange={(e) => setF({ ...f, targetValue: e.target.value })} /></Field>}
          <Field label="Prazo (opcional)"><Input type="date" value={f.targetDate} onChange={(e) => setF({ ...f, targetDate: e.target.value })} /></Field>
          <Button className="w-full" variant="accent" disabled={f.title.trim().length < 2} loading={add.isPending} onClick={() => add.mutate()}><Plus />Adicionar</Button>
        </div></Card>
      <div>{q.isLoading ? <PageLoader /> : !q.data?.length ? <EmptyState icon={Heart} title="Comece pelo seu porquê" description="Pense no que muda na sua vida com a aprovação: segurança, família, carreira, liberdade de escolha." /> :
        <div className="grid gap-3 sm:grid-cols-2">{q.data.map((g) => { const K = KINDS[g.kind]; return <Card key={g.id} className={`p-5 ${g.achieved_at ? 'border-emerald-500/50' : ''}`}>
          <div className="flex items-start gap-3"><K.icon className={`mt-0.5 size-5 shrink-0 ${K.color}`} /><div className="min-w-0 flex-1"><p className="font-bold">{g.title}</p><Badge variant="muted" className="mt-1">{K.label}</Badge>
            {g.description && <p className="mt-2 text-sm text-muted">{g.description}</p>}
            <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">{g.target_value && <span>Meta: {brl(g.target_value)}</span>}{g.target_date && <span>Prazo: {fmtDate(g.target_date, { day: '2-digit', month: 'short', year: 'numeric' })}</span>}{g.achieved_at && <span className="font-semibold text-emerald-600">Conquistado em {fmtDate(g.achieved_at)}</span>}</div></div></div>
          <div className="mt-3 flex justify-end gap-1"><Button size="sm" variant="ghost" onClick={() => toggle.mutate(g)}><CheckCircle2 />{g.achieved_at ? 'Reabrir' : 'Conquistei'}</Button><Button size="icon-sm" variant="ghost" onClick={() => rm.mutate(g.id)} aria-label="Excluir"><Trash2 /></Button></div>
        </Card>; })}</div>}</div>
    </div>
  </div>;
}
