import { Link } from 'react-router';
import { useContest, useLanguage } from '@/hooks/useContest';
import { Route as RouteIcon, BookOpen, ListChecks } from 'lucide-react';
import { useSubjects } from '@/hooks/useSubjects';
import { Card, PageHeader, Progress, Badge, PageLoader, ErrorState } from '@/components/ui';

export default function Tracks() {
  const q = useSubjects(); const { active } = useContest(); const L = useLanguage();
  if (q.isLoading) return <PageLoader />;
  if (q.error) return <ErrorState error={q.error} retry={() => q.refetch()} />;
  const blocks = [...new Set(q.data!.map((s) => s.block))];
  const lang = active?.kind === 'idioma';
  const all = q.data!.flatMap((s) => s.topics); const allDone = all.filter((t) => t.status === 'reviewed' || t.status === 'mastered').length;
  return <div>
    {lang ? <PageHeader icon={RouteIcon} title={`Curso de ${L.name}`} description={`Lições curtas, com explicação, exemplos com áudio e dicas. ${allDone}/${all.length} lições concluídas.`} />
      : <PageHeader icon={RouteIcon} title="Trilhas por disciplina" description={`Conteúdo programático do edital — ${active?.name ?? ''}, com seu progresso por tópico.`} />}
    {blocks.map((b) => <section key={b} className="mb-8">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">{b}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{q.data!.filter((s) => s.block === b).map((s) => {
        const done = s.topics.filter((t) => t.status === 'reviewed' || t.status === 'mastered').length;
        return <Link key={s.slug} to={`/trilhas/${s.slug}`}><Card className="group h-full p-5 transition hover:-translate-y-0.5 hover:border-primary">
          <div className="mb-3 h-1.5 w-12 rounded-full" style={{ background: s.color }} />
          <p className="font-bold leading-tight group-hover:text-primary">{s.name}</p>
          {lang ? <div className="mt-2"><Badge variant="muted">{s.topics.length} lições</Badge></div> : <div className="mt-2 flex flex-wrap gap-1.5"><Badge variant="muted">{s.exam_questions} questões</Badge><Badge variant="muted">peso {s.weight}</Badge></div>}
          <Progress value={(done / Math.max(1, s.topics.length)) * 100} className="mt-4" color={s.color} />
          <p className="mt-1.5 text-xs text-muted">{done}/{s.topics.length} {lang ? 'lições concluídas' : 'tópicos revisados'}</p>
          {!lang && <div className="mt-3 flex gap-3 text-xs text-muted"><span className="flex items-center gap-1"><ListChecks className="size-3.5" />{s.question_count}</span><span className="flex items-center gap-1"><BookOpen className="size-3.5" />{s.material_count}</span></div>}
        </Card></Link>; })}</div>
    </section>)}
  </div>;
}
