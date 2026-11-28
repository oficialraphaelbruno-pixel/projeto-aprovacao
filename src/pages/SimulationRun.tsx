import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Flag, ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { post, put } from '@/lib/api';
import { Button, Card, PageLoader, ErrorState, Dialog, DialogContent, Badge, toast } from '@/components/ui';
import { Markdown } from '@/components/Markdown';
import { cn } from '@/lib/utils';
import { useActivityFeedback, type ActivityResult } from '@/hooks/useActivityFeedback';

interface Run { simulation: { id: number; title: string; duration_minutes: number }; session: { id: number; started_at: string }; questions: Array<{ id: number; statement: string; subject: string; position: number; options: Array<{ label: string; text: string }>; selected: string | null }> }

export default function SimulationRun() {
  const { id } = useParams(); const nav = useNavigate(); const qc = useQueryClient(); const feedback = useActivityFeedback();
  const q = useQuery({ queryKey: ['sim-run', id], queryFn: () => post<Run>(`/simulations/${id}/start`), staleTime: Infinity, refetchOnWindowFocus: false });
  const [answers, setAnswers] = useState<Record<number, string | null>>({});
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [idx, setIdx] = useState(0); const [now, setNow] = useState(Date.now()); const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (q.data) setAnswers(Object.fromEntries(q.data.questions.map((x) => [x.id, x.selected]))); }, [q.data]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const save = useMutation({ mutationFn: ({ qid, label }: { qid: number; label: string | null }) => put(`/simulation-sessions/${q.data!.session.id}/answers/${qid}`, { label }), onError: () => toast('Falha ao salvar resposta — verifique a conexão', { tone: 'error' }) });
  const finish = useMutation({
    mutationFn: () => post<{ activity: ActivityResult; score: number }>(`/simulation-sessions/${q.data!.session.id}/finish`),
    onSuccess: (r) => { feedback(r.activity, 50); qc.invalidateQueries({ queryKey: ['simulations'] }); nav(`/simulados/resultado/${q.data!.session.id}`, { replace: true }); },
    onError: (e) => toast((e as Error).message, { tone: 'error' }),
  });
  const remaining = useMemo(() => q.data ? q.data.simulation.duration_minutes * 60_000 - (now - new Date(q.data.session.started_at).getTime()) : 0, [q.data, now]);
  useEffect(() => { if (q.data && remaining <= 0 && !finish.isPending && !finish.isSuccess) { toast('Tempo esgotado — simulado entregue automaticamente', { tone: 'info' }); finish.mutate(); } }, [remaining, q.data]); // eslint-disable-line react-hooks/exhaustive-deps
  if (q.isLoading) return <PageLoader />;
  if (q.error) return <ErrorState error={q.error} />;
  const run = q.data!; const cur = run.questions[idx];
  const answered = Object.values(answers).filter(Boolean).length;
  const mm = Math.max(0, Math.floor(remaining / 60000)); const ss = Math.max(0, Math.floor((remaining % 60000) / 1000));
  const choose = (label: string) => { const v = answers[cur.id] === label ? null : label; setAnswers((a) => ({ ...a, [cur.id]: v })); save.mutate({ qid: cur.id, label: v }); };
  return <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
    <div>
      <div className="sticky top-16 z-10 -mx-4 mb-4 flex items-center gap-3 border-b border-border bg-bg/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <p className="min-w-0 flex-1 truncate font-bold">{run.simulation.title}</p>
        <span className={cn('flex items-center gap-1.5 rounded-xl px-3 py-1 font-mono text-sm font-bold tabular-nums', remaining < 300_000 ? 'bg-red-500/15 text-red-600' : 'bg-surface-2')}><Clock className="size-4" />{String(Math.floor(mm / 60)).padStart(2, '0')}:{String(mm % 60).padStart(2, '0')}:{String(ss).padStart(2, '0')}</span>
        <Button size="sm" variant="accent" onClick={() => setConfirm(true)}><Send />Entregar</Button>
      </div>
      <Card className="p-5 sm:p-6">
        <div className="mb-3 flex items-center gap-2 text-xs"><span className="font-bold">Questão {idx + 1} de {run.questions.length}</span><Badge variant="muted">{cur.subject}</Badge>
          <button className={cn('ml-auto flex items-center gap-1 rounded-lg px-2 py-1 font-semibold', marked.has(cur.id) ? 'bg-amber-500/15 text-amber-600' : 'text-muted hover:bg-surface-2')} onClick={() => setMarked((m) => { const n = new Set(m); if (n.has(cur.id)) n.delete(cur.id); else n.add(cur.id); return n; })}><Flag className="size-3.5" />Revisar depois</button></div>
        <Markdown text={cur.statement} className="text-[15px]" />
        <div className="mt-5 space-y-2">{cur.options.map((o) => <button key={o.label} onClick={() => choose(o.label)} className={cn('flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition', answers[cur.id] === o.label ? 'border-primary bg-primary/5 ring-2 ring-primary/20' : 'border-border hover:border-primary/50')}>
          <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold', answers[cur.id] === o.label ? 'border-primary bg-primary text-primary-fg' : 'border-border')}>{o.label}</span><span className="pt-0.5"><Markdown text={o.text} /></span></button>)}</div>
        <div className="mt-6 flex justify-between"><Button variant="outline" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><ChevronLeft />Anterior</Button><Button variant="outline" disabled={idx === run.questions.length - 1} onClick={() => setIdx(idx + 1)}>Próxima<ChevronRight /></Button></div>
      </Card>
    </div>
    <Card className="h-fit p-4 lg:sticky lg:top-20">
      <p className="mb-2 text-sm font-bold">Cartão-resposta</p><p className="mb-3 text-xs text-muted">{answered}/{run.questions.length} respondidas · {marked.size} marcadas</p>
      <div className="grid grid-cols-8 gap-1.5 lg:grid-cols-6">{run.questions.map((x, i) => <button key={x.id} onClick={() => setIdx(i)} className={cn('flex aspect-square items-center justify-center rounded-lg border text-xs font-bold', i === idx && 'ring-2 ring-primary', answers[x.id] ? 'border-primary bg-primary text-primary-fg' : 'border-border', marked.has(x.id) && 'border-amber-500')} aria-label={`Questão ${i + 1}`}>{answers[x.id] ?? i + 1}</button>)}</div>
    </Card>
    <Dialog open={confirm} onOpenChange={setConfirm}><DialogContent title="Entregar simulado?" description={`${answered} de ${run.questions.length} questões respondidas. As em branco contam como erro.`}>
      <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setConfirm(false)}>Continuar</Button><Button variant="accent" loading={finish.isPending} onClick={() => finish.mutate()}>Entregar e corrigir</Button></div>
    </DialogContent></Dialog>
  </div>;
}
