import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ClipboardList, Zap, Target, Shuffle, Landmark, NotebookPen, PlayCircle, BarChart3 } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Badge, Button, Select, Input, Field, EmptyState, PageLoader, toast } from '@/components/ui';
import { useSubjects } from '@/hooks/useSubjects';
import { useContest } from '@/hooks/useContest';
import { fmtDateTime } from '@/lib/utils';

interface Sim { id: number; title: string; kind: string; duration_minutes: number; question_count: number; created_by: string; created_at: string; last_session: { id: number; status: string; score: number | null; correct: number | null } | null }
const PRESETS = [
  { source: 'bb_distribution', count: 70, minutes: 300, title: 'Simulado completo (proporção do edital)', icon: Landmark, desc: 'Questões na proporção do edital, no tempo da prova.' },
  { source: 'adaptive', count: 20, minutes: 60, title: 'Adaptativo', icon: Target, desc: 'Prioriza tópicos com menor acerto.' },
  { source: 'errors', count: 15, minutes: 45, title: 'Questões que mais erro', icon: NotebookPen, desc: 'A partir do Caderno de Erros.' },
  { source: 'random', count: 10, minutes: 25, title: 'Minissimulado', icon: Zap, desc: '10 questões aleatórias, 25 min.' },
] as const;
const KIND = { official: 'Oficial', adaptive: 'Adaptativo', custom: 'Personalizado', mini: 'Mini', errors: 'Erros' } as Record<string, string>;

export default function Simulations() {
  const nav = useNavigate(); const subjects = useSubjects(); const { active } = useContest();
  const fullCount = subjects.data?.reduce((a, s) => a + (s.exam_questions ?? 0), 0) || 70; const fullMinutes = active?.kind === 'prefeitura' ? 240 : 300;
  const list = useQuery({ queryKey: ['simulations'], queryFn: () => api<Sim[]>('/simulations') });
  const [custom, setCustom] = useState({ count: 20, minutes: 60, subject: '', origin: '' });
  const create = useMutation({
    mutationFn: (b: Record<string, unknown>) => post<{ id: number }>('/simulations', b),
    onSuccess: (s) => nav(`/simulados/${s.id}`), onError: (e) => toast('Não foi possível criar', { tone: 'error', description: (e as Error).message }),
  });
  return <div>
    <PageHeader icon={ClipboardList} title="Simulados" description="Oficiais, adaptativos, personalizados e minissimulados. Correção automática pelo gabarito validado — sem IA." />
    <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{PRESETS.map((p) => <Card key={p.source} className="flex flex-col p-5">
      <div className="mb-3 w-fit rounded-xl bg-primary/10 p-2.5 text-primary"><p.icon className="size-5" /></div>
      <p className="font-bold">{p.title}</p><p className="mt-1 flex-1 text-sm text-muted">{p.source === 'bb_distribution' ? `${fullCount} questões na proporção do edital, ${fullMinutes / 60} horas.` : p.desc}</p>
      <Button className="mt-4" onClick={() => create.mutate({ source: p.source, count: p.source === 'bb_distribution' ? fullCount : p.count, durationMinutes: p.source === 'bb_distribution' ? fullMinutes : p.minutes, title: p.title })} loading={create.isPending && create.variables?.source === p.source}><PlayCircle />Iniciar</Button>
    </Card>)}</div>
    <Card className="mb-8 p-5">
      <p className="mb-3 flex items-center gap-2 font-bold"><Shuffle className="size-4" />Simulado personalizado</p>
      <div className="grid gap-3 sm:grid-cols-5">
        <Field label="Disciplina"><Select value={custom.subject} onChange={(e) => setCustom({ ...custom, subject: e.target.value })}><option value="">Todas</option>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select></Field>
        <Field label="Origem"><Select value={custom.origin} onChange={(e) => setCustom({ ...custom, origin: e.target.value })}><option value="">Todas</option><option value="official">Só oficiais</option><option value="ai">Só inéditas (IA)</option></Select></Field>
        <Field label="Questões"><Input type="number" min={1} max={120} value={custom.count} onChange={(e) => setCustom({ ...custom, count: Number(e.target.value) })} /></Field>
        <Field label="Minutos"><Input type="number" min={5} max={360} value={custom.minutes} onChange={(e) => setCustom({ ...custom, minutes: Number(e.target.value) })} /></Field>
        <div className="flex items-end"><Button className="w-full" variant="accent" loading={create.isPending && create.variables?.source === 'random' && !!create.variables?.custom}
          onClick={() => create.mutate({ source: 'random', custom: true, count: custom.count, durationMinutes: custom.minutes, subjectSlugs: custom.subject ? [custom.subject] : undefined, origins: custom.origin ? [custom.origin] : undefined, title: 'Simulado personalizado' })}>Criar</Button></div>
      </div>
    </Card>
    <h2 className="mb-3 font-bold">Histórico</h2>
    {list.isLoading ? <PageLoader /> : list.data?.length ? <div className="space-y-2">{list.data.map((s) => <Card key={s.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{s.title}</p><Badge variant="muted">{KIND[s.kind] ?? s.kind}</Badge>{s.created_by === 'ai' && <Badge variant="gold">criado pelo Mentor</Badge>}</div>
        <p className="text-xs text-muted">{s.question_count} questões · {s.duration_minutes} min · {fmtDateTime(s.created_at)}</p></div>
      {s.last_session?.status === 'finished' ? <><span className="text-lg font-extrabold tabular-nums">{Math.round(s.last_session.score ?? 0)}%</span><Button asChild size="sm" variant="outline"><Link to={`/simulados/resultado/${s.last_session.id}`}><BarChart3 />Resultado</Link></Button><Button asChild size="sm" variant="ghost"><Link to={`/simulados/${s.id}`}>Refazer</Link></Button></>
        : <Button asChild size="sm"><Link to={`/simulados/${s.id}`}><PlayCircle />{s.last_session ? 'Continuar' : 'Iniciar'}</Link></Button>}
    </Card>)}</div> : <EmptyState icon={ClipboardList} title="Nenhum simulado ainda" description="Crie um acima ou peça ao Mentor IA: “Crie um simulado com as questões que mais erro”." />}
  </div>;
}
