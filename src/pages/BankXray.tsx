import { useQuery } from '@tanstack/react-query';
import { useContest } from '@/hooks/useContest';
import { ScanSearch } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, PageHeader, PageLoader, EmptyState, Progress, Badge } from '@/components/ui';
import { SimpleBars } from '@/components/LazyCharts';

interface X { official_total: number; by_subject: Array<{ subject: string; n: number }>; by_topic: Array<{ topic: string; subject: string; n: number }>; by_year: Array<{ year: number; n: number }>; answer_distribution: Array<{ label: string; n: number }>; annulled: number; syllabus_weights: Array<{ subject: string; exam_questions: number; weight: number; block: string }> }

export default function BankXray() {
  const { active } = useContest();
  const q = useQuery({ queryKey: ['xray'], queryFn: () => api<X>('/bank-xray') });
  if (q.isLoading) return <PageLoader />;
  const x = q.data!; const maxTopic = Math.max(1, ...x.by_topic.map((t) => t.n));
  const totalQ = x.syllabus_weights.reduce((s, w) => s + (w.exam_questions ?? 0), 0);
  return <div>
    <PageHeader icon={ScanSearch} title="Raio-X da banca examinadora" description={`Estatísticas das questões oficiais importadas${active?.board ? ` (${active.board})` : ''} e da distribuição do edital.`} />
    <Card className="mb-6 p-5"><p className="mb-1 font-bold">Distribuição do edital — {active?.name}</p><p className="mb-4 text-sm text-muted">{totalQ} questões objetivas · peso maior para Conhecimentos Específicos · conferir no edital vigente</p>
      <div className="grid gap-3 sm:grid-cols-2">{x.syllabus_weights.map((w) => <div key={w.subject}><div className="flex justify-between text-sm"><span>{w.subject}</span><span className="text-muted">{w.exam_questions} q · peso {w.weight}</span></div><Progress value={(w.exam_questions / Math.max(1, totalQ)) * 100 * 3} className="mt-1" /></div>)}</div></Card>
    {!Number(x.official_total) ? <EmptyState icon={ScanSearch} title="Ainda não há questões oficiais importadas" description="O ranking de incidência, a distribuição de gabaritos e as anulações aparecem assim que as provas anteriores forem importadas com o script de importação." /> : <>
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5"><p className="mb-3 font-bold">Questões por disciplina</p><SimpleBars data={x.by_subject.map((s) => ({ label: s.subject.split(' ')[0], value: s.n }))} /></Card>
        <Card className="p-5"><p className="mb-3 font-bold">Distribuição das alternativas corretas</p><SimpleBars data={x.answer_distribution.map((a) => ({ label: a.label, value: a.n }))} color="#465eff" /><p className="mt-2 text-xs text-muted">{x.annulled} questão(ões) anulada(s) · {x.official_total} oficiais</p></Card>
      </div>
      <Card className="p-5"><p className="mb-4 font-bold">Ranking de incidência dos assuntos</p><div className="space-y-2.5">{x.by_topic.map((t, i) => <div key={t.topic} className="flex items-center gap-3">
        <span className="w-6 text-right text-sm font-bold text-muted">{i + 1}</span><div className="min-w-0 flex-1"><div className="flex justify-between text-sm"><span className="truncate">{t.topic} <Badge variant="muted">{t.subject}</Badge></span><b>{t.n}</b></div><Progress value={(t.n / maxTopic) * 100} className="mt-1 h-1.5" /></div></div>)}</div></Card>
    </>}
  </div>;
}
