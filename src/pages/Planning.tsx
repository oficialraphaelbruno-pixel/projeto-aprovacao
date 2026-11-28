import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarRange, Sparkles, Timer, ChevronRight, RotateCw } from 'lucide-react';
import { api, post, put } from '@/lib/api';
import { Card, PageHeader, Button, Input, Field, Progress, Badge, EmptyState, PageLoader, toast } from '@/components/ui';

interface Plan { id: number; title: string; weekly_hours: number; start_date: string; end_date: string | null; created_by: string; cycle: Array<{ id: number; subject: string; slug: string; color: string; minutes: number; doneThisWeek: number }> }
interface Session { sessionId: number; minutes: number; blocks: Array<{ kind: string; title: string; minutes: number; link: string; detail?: string }> }
interface Goal { period: string; metric: string; target: number }

export default function Planning() {
  const qc = useQueryClient();
  const plan = useQuery({ queryKey: ['plan'], queryFn: () => api<Plan | null>('/plans/active') });
  const goals = useQuery({ queryKey: ['study-goals'], queryFn: () => api<Goal[]>('/study-goals') });
  const [hours, setHours] = useState(15); const [examDate, setExamDate] = useState(''); const [minutes, setMinutes] = useState(60);
  const [session, setSession] = useState<Session | null>(null);
  const createPlan = useMutation({ mutationFn: () => post('/plans', { weeklyHours: hours, examDate: examDate || null }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['plan'] }); toast('Plano e ciclo criados', { tone: 'success' }); } });
  const guided = useMutation({ mutationFn: () => post<Session>('/study-sessions/guided', { minutes }), onSuccess: setSession });
  const setGoal = useMutation({ mutationFn: (g: Goal) => put('/study-goals', g), onSuccess: () => qc.invalidateQueries({ queryKey: ['study-goals'] }) });
  const goal = (period: string, metric: string) => goals.data?.find((g) => g.period === period && g.metric === metric)?.target;
  return <div>
    <PageHeader icon={CalendarRange} title="Planejamento e ciclo de estudos" description="Distribuição semanal por peso no edital × seu desempenho, e sessões personalizadas para o tempo que você tem hoje. Tudo calculado por algoritmo." />
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <p className="mb-1 flex items-center gap-2 font-bold"><Sparkles className="size-4 text-primary" />Quanto tempo você tem hoje?</p>
        <p className="mb-4 text-sm text-muted">Monta uma sessão: revisões vencidas → caderno de erros → pontos fracos → avanço no conteúdo.</p>
        <div className="flex gap-2">{[30, 60, 90, 120].map((m) => <Button key={m} size="sm" variant={minutes === m ? 'default' : 'outline'} onClick={() => setMinutes(m)}>{m} min</Button>)}<Input type="number" className="w-24" min={10} max={300} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} aria-label="Minutos" /></div>
        <Button className="mt-4 w-full" variant="accent" onClick={() => guided.mutate()} loading={guided.isPending}>Montar minha sessão</Button>
        {session && <div className="mt-5 space-y-2">{session.blocks.map((b, i) => <Link key={i} to={b.link} className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary">
          <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{b.title}</p>{b.detail && <p className="text-xs text-muted">{b.detail}</p>}</div><Badge variant="muted">{b.minutes} min</Badge><ChevronRight className="size-4 text-muted" /></Link>)}
          <Button asChild variant="outline" className="w-full"><Link to="/foco"><Timer />Iniciar Pomodoro</Link></Button></div>}
      </Card>
      <Card className="p-5">
        <p className="mb-4 font-bold">Metas pessoais</p>
        <div className="grid grid-cols-2 gap-3">
          {([['daily', 'minutes', 'Minutos por dia'], ['daily', 'questions', 'Questões por dia'], ['weekly', 'simulations', 'Simulados por semana'], ['daily', 'flashcards', 'Flashcards por dia']] as const).map(([p, m, label]) =>
            <Field key={`${p}${m}`} label={label}><Input type="number" min={1} defaultValue={goal(p, m) ?? ''} placeholder="—" onBlur={(e) => e.target.value && setGoal.mutate({ period: p, metric: m, target: Number(e.target.value) })} /></Field>)}
        </div>
        <p className="mt-3 text-xs text-muted">As missões diárias e semanais acompanham automaticamente seu progresso.</p>
      </Card>
    </div>
    <h2 className="mb-3 mt-8 font-bold">Ciclo de estudos semanal</h2>
    {plan.isLoading ? <PageLoader /> : plan.data ? <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><p className="font-bold">{plan.data.title}</p><p className="text-xs text-muted">{plan.data.weekly_hours} h/semana{plan.data.end_date ? ` · prova em ${new Date(plan.data.end_date).toLocaleDateString('pt-BR')}` : ''}{plan.data.created_by === 'ai' ? ' · criado pelo Mentor' : ''}</p></div>
        <Button size="sm" variant="outline" onClick={() => { setHours(plan.data!.weekly_hours); createPlan.mutate(); }} loading={createPlan.isPending}><RotateCw />Recalcular com meu desempenho</Button></div>
      <div className="space-y-3">{plan.data.cycle.map((c) => <div key={c.id}><div className="flex items-center justify-between text-sm"><Link to={`/trilhas/${c.slug}`} className="font-medium hover:text-primary">{c.subject}</Link><span className="tabular-nums text-muted">{c.doneThisWeek}/{c.minutes} min</span></div>
        <Progress value={(c.doneThisWeek / c.minutes) * 100} className="mt-1" color={c.color} /></div>)}</div>
    </Card> : <EmptyState icon={CalendarRange} title="Sem plano ativo" description="Defina suas horas semanais e a data da prova (opcional)." action={<div className="flex flex-wrap items-end justify-center gap-2">
      <Field label="Horas/semana"><Input type="number" className="w-28" min={1} max={80} value={hours} onChange={(e) => setHours(Number(e.target.value))} /></Field>
      <Field label="Data da prova"><Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} /></Field>
      <Button variant="accent" onClick={() => createPlan.mutate()} loading={createPlan.isPending}>Criar plano</Button></div>} />}
  </div>;
}
