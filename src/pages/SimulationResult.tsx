import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, XCircle, MinusCircle, ArrowLeft, Bot } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, PageHeader, Ring, Badge, PageLoader, Progress, Button } from '@/components/ui';
import { Markdown } from '@/components/Markdown';
import { ORIGIN_BADGE } from '@/components/QuestionCard';
import { cn } from '@/lib/utils';

interface Result { title: string; score: number; correct: number; wrong: number; blank: number; annulled: number; duration_seconds: number; per_subject: Record<string, { correct: number; total: number }>; report: string;
  questions: Array<{ id: number; statement: string; origin: 'official' | 'ai' | 'manual'; subject: string; selected_label: string | null; correct_label: string; annulled: boolean; options: Array<{ label: string; text: string }>; explanation: string | null }> }

export default function SimulationResult() {
  const { sid } = useParams();
  const q = useQuery({ queryKey: ['sim-result', sid], queryFn: () => api<Result>(`/simulation-sessions/${sid}/result`) });
  if (q.isLoading) return <PageLoader />;
  const r = q.data!;
  return <div>
    <Link to="/simulados" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" />Simulados</Link>
    <PageHeader title={r.title} description={`Duração: ${Math.round((r.duration_seconds ?? 0) / 60)} min`} />
    <div className="mb-6 grid gap-6 lg:grid-cols-3">
      <Card className="flex items-center gap-6 p-6"><Ring value={r.score} size={130}><span className="text-3xl font-extrabold">{Math.round(r.score)}%</span><span className="text-xs text-muted">nota ponderada</span></Ring>
        <div className="space-y-1.5 text-sm"><p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-emerald-600" />{r.correct} acertos</p><p className="flex items-center gap-2"><XCircle className="size-4 text-red-600" />{r.wrong} erros</p><p className="flex items-center gap-2"><MinusCircle className="size-4 text-muted" />{r.blank} em branco</p>{r.annulled > 0 && <p className="text-xs text-muted">{r.annulled} anulada(s)</p>}</div></Card>
      <Card className="p-6 lg:col-span-2"><p className="mb-3 font-bold">Por disciplina</p><div className="space-y-3">{Object.entries(r.per_subject ?? {}).map(([name, v]) => <div key={name}>
        <div className="flex justify-between text-sm"><span>{name}</span><span className="font-semibold">{v.correct}/{v.total}</span></div><Progress value={(v.correct / v.total) * 100} className="mt-1" /></div>)}</div></Card>
    </div>
    <Card className="mb-6 p-5"><p className="mb-2 font-bold">Análise</p><Markdown text={r.report ?? ''} className="text-sm" />
      <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/mentor"><Bot />Discutir com o Mentor</Link></Button></Card>
    <h2 className="mb-3 font-bold">Gabarito comentado</h2>
    <div className="space-y-3">{r.questions.map((x, i) => { const ok = x.annulled || x.selected_label === x.correct_label; return <details key={x.id} className="group rounded-2xl border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
        {ok ? <CheckCircle2 className="size-5 shrink-0 text-emerald-600" /> : x.selected_label ? <XCircle className="size-5 shrink-0 text-red-600" /> : <MinusCircle className="size-5 shrink-0 text-muted" />}
        <span className="text-sm font-bold">Q{i + 1}</span><Badge variant="muted">{x.subject}</Badge><Badge variant={ORIGIN_BADGE[x.origin].variant}>{ORIGIN_BADGE[x.origin].label}</Badge>
        <span className="ml-auto text-xs text-muted">Sua: {x.selected_label ?? '—'} · Gabarito: {x.annulled ? 'Anulada' : x.correct_label}</span></summary>
      <div className="border-t border-border p-4"><Markdown text={x.statement} className="text-sm" />
        <div className="mt-3 space-y-1.5">{x.options.map((o) => <p key={o.label} className={cn('rounded-lg px-3 py-2 text-sm', o.label === x.correct_label && 'bg-emerald-500/10 font-medium', o.label === x.selected_label && o.label !== x.correct_label && 'bg-red-500/10')}><b>{o.label})</b> {o.text}</p>)}</div>
        {x.explanation && <div className="mt-3 rounded-xl bg-primary/5 p-3"><Markdown text={x.explanation} className="text-sm" /></div>}</div>
    </details>; })}</div>
  </div>;
}
