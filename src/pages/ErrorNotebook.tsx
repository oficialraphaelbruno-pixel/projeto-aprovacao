import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NotebookPen, CheckCircle2, ClipboardList } from 'lucide-react';
import { api, put, post } from '@/lib/api';
import { Card, PageHeader, Badge, Button, Select, Tabs, TabsList, TabsTrigger, EmptyState, PageLoader, Textarea, toast } from '@/components/ui';
import { Markdown } from '@/components/Markdown';
import { useNavigate } from 'react-router';

interface Err { id: number; question_id: number; note: string | null; times_wrong: number; category: string | null; category_name: string | null; statement: string; subject: string; topic: string | null; correct_label: string; options: Array<{ label: string; text: string }> }

export default function ErrorNotebook() {
  const [tab, setTab] = useState('abertos'); const qc = useQueryClient(); const nav = useNavigate();
  const q = useQuery({ queryKey: ['errors', tab], queryFn: () => api<Err[]>(`/errors?status=${tab === 'resolvidos' ? 'resolvidos' : ''}`) });
  const cats = useQuery({ queryKey: ['error-cats'], queryFn: () => api<Array<{ slug: string; name: string }>>('/error-categories'), staleTime: Infinity });
  const upd = useMutation({ mutationFn: ({ id, ...b }: { id: number; category?: string | null; note?: string | null; resolved?: boolean }) => put(`/errors/${id}`, b), onSuccess: () => qc.invalidateQueries({ queryKey: ['errors'] }) });
  const sim = useMutation({ mutationFn: () => post<{ id: number }>('/simulations', { source: 'errors', count: 20, title: 'Simulado do Caderno de Erros' }), onSuccess: (s) => nav(`/simulados/${s.id}`), onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  const [show, setShow] = useState<Record<number, boolean>>({});
  return <div>
    <PageHeader icon={NotebookPen} title="Caderno de erros" description="Toda questão errada entra aqui automaticamente e é agendada na revisão espaçada. Classifique o tipo de erro para atacar a causa." actions={<Button variant="accent" onClick={() => sim.mutate()} loading={sim.isPending}><ClipboardList />Simulado dos meus erros</Button>} />
    <Tabs value={tab} onValueChange={setTab} className="mb-4"><TabsList><TabsTrigger value="abertos">Em aberto</TabsTrigger><TabsTrigger value="resolvidos">Resolvidos</TabsTrigger></TabsList></Tabs>
    {q.isLoading ? <PageLoader /> : !q.data?.length ? <EmptyState icon={NotebookPen} title={tab === 'abertos' ? 'Nenhum erro em aberto' : 'Nada resolvido ainda'} description={<>Resolva questões no <Link to="/questoes" className="text-primary underline">Banco de questões</Link>.</>} /> :
    <div className="space-y-3">{q.data.map((e) => <Card key={e.id} className="p-5">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs"><Badge variant="muted">{e.subject}</Badge>{e.topic && <span className="text-muted">{e.topic}</span>}<Badge variant="danger">errou {e.times_wrong}×</Badge></div>
      <Markdown text={e.statement} className="text-sm" />
      {show[e.id] ? <div className="mt-3 space-y-1">{e.options.map((o) => <p key={o.label} className={o.label === e.correct_label ? 'rounded-lg bg-emerald-500/10 px-3 py-1.5 text-sm font-medium' : 'px-3 py-1.5 text-sm'}><b>{o.label})</b> {o.text}</p>)}</div>
        : <Button size="sm" variant="ghost" className="mt-2" onClick={() => setShow({ ...show, [e.id]: true })}>Ver alternativas e gabarito</Button>}
      <div className="mt-3 grid gap-2 sm:grid-cols-[220px_1fr_auto]">
        <Select value={e.category ?? ''} onChange={(ev) => upd.mutate({ id: e.id, category: ev.target.value || null })} aria-label="Tipo de erro"><option value="">Tipo de erro…</option>{cats.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select>
        <Textarea rows={1} defaultValue={e.note ?? ''} placeholder="O que aprendi com este erro?" onBlur={(ev) => ev.target.value !== (e.note ?? '') && upd.mutate({ id: e.id, note: ev.target.value })} />
        <Button variant="outline" onClick={() => upd.mutate({ id: e.id, resolved: tab !== 'resolvidos' })}><CheckCircle2 />{tab === 'resolvidos' ? 'Reabrir' : 'Resolvido'}</Button>
      </div>
    </Card>)}</div>}
  </div>;
}
