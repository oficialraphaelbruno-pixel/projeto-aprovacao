import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Target, Clock, Brain, Gauge } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, PageHeader, Stat, PageLoader, Select, Progress, Badge, Ring } from '@/components/ui';
import { ActivityArea, SubjectBars, TrendLine, StackedBars, SubjectRadar, SimpleBars } from '@/components/LazyCharts';
import { num, pct, fmtDate } from '@/lib/utils';

interface A {
  performance: { subjects: Array<{ name: string; color: string; attempts: number; correct: number; accuracy: number | null }>; total_attempts: number; total_correct: number; attempts_7d: number; correct_7d: number; open_errors: number };
  statistics: { series: Array<{ day: string; minutes: number; questions: number; correct: number; flashcards: number; xp: number }>; total_minutes: number; level: { level: number; streak_days: number; best_streak: number } | null };
  readiness: { index: number; parts: { accuracy: number; coverage: number; retention: number; consistency: number }; formula: string };
  weak: { weakTopics: Array<{ topic: string; subject: string; accuracy: number; attempts: number }> };
  memory: Array<{ day: string; again: number; hard: number; good: number; easy: number }>; simulation_trend: Array<{ finished_at: string; score: number; title: string }>;
  by_hour: Array<{ hour: number; n: number; acc: number }>; avg_seconds_per_question: number | null; by_origin: Array<{ origin: string; n: number; acc: number }>;
}

export default function Analytics() {
  const [days, setDays] = useState(30);
  const q = useQuery({ queryKey: ['analytics', days], queryFn: () => api<A>(`/analytics?dias=${days}`) });
  if (q.isLoading) return <PageLoader />;
  const a = q.data!; const p = a.performance;
  return <div>
    <PageHeader icon={BarChart3} title="Analytics de desempenho" description="Indicadores calculados a partir das suas respostas, revisões, simulados e sessões de estudo." actions={<Select className="w-36" value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>7 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option></Select>} />
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Questões" value={num(p.total_attempts)} hint={`Acerto geral ${pct(p.total_attempts ? p.total_correct / p.total_attempts : null)}`} icon={Target} />
      <Stat label="Últimos 7 dias" value={num(p.attempts_7d)} hint={`Acerto ${pct(p.attempts_7d ? p.correct_7d / p.attempts_7d : null)}`} icon={Target} tone="success" />
      <Stat label="Horas estudadas" value={(Number(a.statistics.total_minutes) / 60).toFixed(1)} hint={`Tempo médio/questão: ${a.avg_seconds_per_question ?? '—'} s`} icon={Clock} />
      <Stat label="Erros em aberto" value={num(p.open_errors)} hint={`Melhor sequência: ${a.statistics.level?.best_streak ?? 0} dias`} icon={Brain} tone="danger" />
    </div>
    <div className="mb-6 grid gap-6 lg:grid-cols-3">
      <Card className="p-5"><p className="mb-3 flex items-center gap-2 font-bold"><Gauge className="size-4" />Índice de preparação</p>
        <div className="flex items-center gap-5"><Ring value={a.readiness.index} size={120}><span className="text-3xl font-extrabold">{a.readiness.index}</span></Ring>
          <div className="flex-1 space-y-2 text-xs">{([['accuracy', 'Acerto ponderado'], ['coverage', 'Cobertura'], ['retention', 'Retenção'], ['consistency', 'Constância']] as const).map(([k, l]) => <div key={k}><div className="flex justify-between"><span>{l}</span><b>{pct(a.readiness.parts[k])}</b></div><Progress value={a.readiness.parts[k] * 100} className="mt-0.5 h-1.5" /></div>)}</div></div>
        <p className="mt-3 text-[11px] text-muted">{a.readiness.formula}. Estimativa pedagógica — não é previsão de aprovação.</p></Card>
      <Card className="p-5 lg:col-span-2"><p className="mb-3 font-bold">Atividade diária</p><ActivityArea data={a.statistics.series} /></Card>
    </div>
    <div className="mb-6 grid gap-6 lg:grid-cols-2">
      <Card className="p-5"><p className="mb-3 font-bold">Acerto por disciplina</p><SubjectBars data={p.subjects.filter((s) => s.attempts > 0).map((s) => ({ name: s.name, accuracy: Math.round((s.accuracy ?? 0) * 100), color: s.color }))} />{!p.subjects.some((s) => s.attempts) && <p className="text-sm text-muted">Sem dados ainda.</p>}</Card>
      <Card className="p-5"><p className="mb-3 font-bold">Equilíbrio entre disciplinas</p><SubjectRadar data={p.subjects.map((s) => ({ subject: s.name.split(' ').slice(0, 2).join(' '), value: Math.round((s.accuracy ?? 0) * 100) }))} /></Card>
    </div>
    <div className="mb-6 grid gap-6 lg:grid-cols-2">
      <Card className="p-5"><p className="mb-3 font-bold">Evolução nos simulados</p>{a.simulation_trend.length ? <TrendLine data={a.simulation_trend.map((s) => ({ label: fmtDate(s.finished_at), nota: Math.round(s.score) }))} dataKey="nota" name="Nota" yUnit="%" /> : <p className="text-sm text-muted">Conclua simulados para ver a evolução.</p>}</Card>
      <Card className="p-5"><p className="mb-3 font-bold">Memória (revisões por avaliação)</p>{a.memory.length ? <StackedBars data={a.memory.map((m) => ({ label: m.day.slice(5), Esqueci: m.again, Difícil: m.hard, Bom: m.good, Fácil: m.easy }))} keys={[{ key: 'Esqueci', name: 'Esqueci', color: '#ef4444' }, { key: 'Difícil', name: 'Difícil', color: '#f59e0b' }, { key: 'Bom', name: 'Bom', color: '#465eff' }, { key: 'Fácil', name: 'Fácil', color: '#0ea5e9' }]} /> : <p className="text-sm text-muted">Sem revisões no período.</p>}</Card>
    </div>
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5"><p className="mb-3 font-bold">Pontos fracos (tópicos)</p>{a.weak.weakTopics.length ? <div className="space-y-2">{a.weak.weakTopics.map((w) => <div key={w.topic}><div className="flex justify-between text-sm"><span>{w.topic} <Badge variant="muted">{w.subject}</Badge></span><b>{pct(Number(w.accuracy))}</b></div><Progress value={Number(w.accuracy) * 100} className="mt-1 h-1.5" barClassName="from-red-500 to-amber-500" /></div>)}</div> : <p className="text-sm text-muted">Resolva ao menos 3 questões por tópico para identificar fragilidades.</p>}</Card>
      <Card className="p-5"><p className="mb-3 font-bold">Desempenho por horário</p>{a.by_hour.length ? <SimpleBars data={a.by_hour.map((h) => ({ label: `${h.hour}h`, value: Math.round(Number(h.acc) * 100) }))} unit="%" /> : <p className="text-sm text-muted">Sem dados.</p>}
        <div className="mt-3 flex gap-2">{a.by_origin.map((o) => <Badge key={o.origin} variant="muted">{o.origin === 'official' ? 'Oficiais' : o.origin === 'ai' ? 'IA' : 'Autorais'}: {pct(Number(o.acc))} ({o.n})</Badge>)}</div></Card>
    </div>
  </div>;
}
