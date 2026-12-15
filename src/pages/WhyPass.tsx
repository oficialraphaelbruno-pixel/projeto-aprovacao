import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, Plus, Trash2, CheckCircle2, Target, Wallet, Briefcase, Sparkles, ChevronLeft, ChevronRight, Pause, Play, Flame } from 'lucide-react';
import { api, post, put, del } from '@/lib/api';
import { Card, PageHeader, Button, Input, Textarea, Field, Select, EmptyState, PageLoader, Badge } from '@/components/ui';
import { brl, fmtDate } from '@/lib/utils';
import { useContest, useLanguage } from '@/hooks/useContest';

interface Goal { id: number; kind: 'why' | 'financial' | 'personal' | 'career'; title: string; description: string | null; target_value: string | null; target_date: string | null; achieved_at: string | null }
const KINDS = { why: { label: 'Meu porquê', icon: Heart, color: 'text-rose-500' }, financial: { label: 'Objetivo financeiro', icon: Wallet, color: 'text-emerald-600' }, personal: { label: 'Objetivo pessoal', icon: Sparkles, color: 'text-sky-600' }, career: { label: 'Carreira', icon: Briefcase, color: 'text-amber-600' } };

interface Quote { id: number; text: string; theme: string; index: number; total: number }
const ROTATE_MS = 12_000;

/** Frases de impacto que giram sozinhas a cada 12 s (pausa ao passar o mouse ou no botão). */
function PainQuotes({ goals }: { goals: Goal[] }) {
  const [offset, setOffset] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const q = useQuery({ queryKey: ['quote-why', offset], queryFn: () => api<Quote | null>(`/quotes/why?offset=${offset}`), staleTime: Infinity, placeholderData: (p) => p });
  useEffect(() => {
    if (paused || hover) return;
    const t = setTimeout(() => setOffset((o) => o + 1), ROTATE_MS);
    return () => clearTimeout(t);
  }, [offset, paused, hover]);
  const whys = goals.filter((g) => !g.achieved_at);
  const reminder = whys.length ? whys[((offset % whys.length) + whys.length) % whys.length] : null;
  if (!q.data) return null;
  return <section onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} className="relative mb-6 overflow-hidden rounded-3xl bg-hero p-6 text-white shadow-xl sm:p-8" aria-live="polite">
    <div className="absolute -right-10 -top-10 size-56 rounded-full bg-bb-yellow/10 blur-2xl" />
    <div className="relative">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-bb-yellow"><Flame className="size-4" />Lembre o que está em jogo</p>
      <blockquote key={q.data.id} className="mt-3 min-h-[5.5rem] max-w-3xl text-lg font-semibold leading-relaxed sm:text-2xl animate-fade-in">“{q.data.text}”</blockquote>
      {reminder && <p className="mt-3 text-sm text-white/75"><Heart className="mr-1 inline size-3.5 text-rose-300" />Seu porquê: <span className="font-semibold text-white">{reminder.title}</span></p>}
      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-white/60">
        <button onClick={() => setOffset((o) => o - 1)} aria-label="Frase anterior" className="rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20"><ChevronLeft className="size-4" /></button>
        <button onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Continuar rotação' : 'Pausar rotação'} className="rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20">{paused ? <Play className="size-4" /> : <Pause className="size-4" />}</button>
        <button onClick={() => setOffset((o) => o + 1)} aria-label="Próxima frase" className="rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20"><ChevronRight className="size-4" /></button>
        <span className="ml-1">{q.data.index}/{q.data.total} · {paused ? 'pausado' : 'muda sozinha a cada 12 s'}</span>
      </div>
    </div>
  </section>;
}

export default function WhyPass() {
  const isLang = useContest().active?.kind === 'idioma'; const L = useLanguage();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['goals'], queryFn: () => api<Goal[]>('/goals') });
  const [f, setF] = useState({ kind: 'why' as Goal['kind'], title: '', description: '', targetValue: '', targetDate: '' });
  const inv = () => { qc.invalidateQueries({ queryKey: ['goals'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); };
  const add = useMutation({ mutationFn: () => post('/goals', { kind: f.kind, title: f.title, description: f.description || null, targetValue: f.targetValue ? Number(f.targetValue) : null, targetDate: f.targetDate || null }), onSuccess: () => { setF({ ...f, title: '', description: '', targetValue: '', targetDate: '' }); inv(); } });
  const toggle = useMutation({ mutationFn: (g: Goal) => put(`/goals/${g.id}`, { achieved: !g.achieved_at }), onSuccess: inv });
  const rm = useMutation({ mutationFn: (id: number) => del(`/goals/${id}`), onSuccess: inv });
  return <div>
    <PageHeader icon={Heart} title={isLang ? `Por que aprender ${L.name}?` : 'Por que eu quero passar?'} description="Registre seus motivos e objetivos. Eles aparecem no seu dashboard para lembrar o que está em jogo nos dias difíceis." />
    <PainQuotes goals={q.data ?? []} />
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
