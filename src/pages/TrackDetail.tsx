import { Link, useParams } from 'react-router';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ListChecks, BookOpen, Bot, Layers } from 'lucide-react';
import { useSubjects } from '@/hooks/useSubjects';
import { api, put } from '@/lib/api';
import { Card, PageHeader, Badge, Button, PageLoader, Select, EmptyState } from '@/components/ui';
import { pct } from '@/lib/utils';
import { LessonList } from '@/components/LessonView';

const STATUS = { not_started: 'Não iniciado', studying: 'Estudando', reviewed: 'Revisado', mastered: 'Dominado' } as const;
const COLORS = { not_started: 'muted', studying: 'warning', reviewed: 'default', mastered: 'success' } as const;

export default function TrackDetail() {
  const { slug } = useParams(); const qc = useQueryClient();
  const q = useSubjects();
  const lib = useQuery({ queryKey: ['library'], queryFn: () => api<Array<{ id: number; title: string; subject_slug: string; pages: number }>>('/library') });
  const setStatus = useMutation({ mutationFn: ({ id, status }: { id: number; status: string }) => put(`/topics/${id}/progress`, { status }), onSuccess: () => qc.invalidateQueries({ queryKey: ['subjects'] }) });
  if (q.isLoading) return <PageLoader />;
  const s = q.data?.find((x) => x.slug === slug);
  if (!s) return <EmptyState title="Disciplina não encontrada" action={<Button asChild variant="outline"><Link to="/trilhas">Voltar</Link></Button>} />;
  const mats = lib.data?.filter((m) => m.subject_slug === s.slug) ?? [];
  if (s.topics.some((t) => t.lesson)) {
    const done = s.topics.filter((t) => t.status === 'reviewed' || t.status === 'mastered').length;
    return <div className="mx-auto max-w-3xl">
      <Link to="/trilhas" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" />Curso</Link>
      <PageHeader title={s.name} description={`${s.block} · ${done}/${s.topics.length} lições concluídas`} actions={<Button asChild variant="outline"><Link to="/mentor"><Bot />Perguntar ao Professor IA</Link></Button>} />
      <LessonList topics={s.topics} onStatus={(id, status) => setStatus.mutate({ id, status })} />
    </div>;
  }
  return <div>
    <Link to="/trilhas" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" />Trilhas</Link>
    <PageHeader title={s.name} description={`${s.block} · ${s.exam_questions} questões no edital · peso ${s.weight}`} actions={<>
      <Button asChild variant="accent"><Link to={`/questoes?disciplina=${s.slug}`}><ListChecks />Praticar</Link></Button>
      <Button asChild variant="outline"><Link to="/mentor"><Bot />Perguntar ao Mentor</Link></Button></>} />
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2 divide-y divide-border">
        {s.topics.map((t, i) => <div key={t.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3"><span className="mt-0.5 text-xs font-bold text-muted">{String(i + 1).padStart(2, '0')}</span>
            <div className="min-w-0"><p className="font-medium">{t.name}</p><p className="text-xs text-muted">{t.attempts ? `${pct(t.correct / t.attempts)} de acerto em ${t.attempts} questões` : 'Sem questões resolvidas'}{t.incidence ? ` · incidência ${t.incidence}` : ''}</p></div></div>
          <div className="flex items-center gap-2"><Badge variant={COLORS[t.status as keyof typeof COLORS]}>{STATUS[t.status as keyof typeof STATUS]}</Badge>
            <Select className="h-8 w-36 text-xs" value={t.status} onChange={(e) => setStatus.mutate({ id: t.id, status: e.target.value })} aria-label={`Status de ${t.name}`}>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></div>
        </div>)}
      </Card>
      <div className="space-y-4">
        <Card className="p-5"><p className="mb-3 flex items-center gap-2 font-bold"><BookOpen className="size-4" />Materiais</p>
          {mats.length ? mats.map((m) => <Link key={m.id} to={`/biblioteca?material=${m.id}`} className="block rounded-lg px-2 py-1.5 text-sm hover:bg-surface-2">{m.title} <span className="text-xs text-muted">· {m.pages} p.</span></Link>) : <p className="text-sm text-muted">Nenhuma apostila importada para esta disciplina ainda.</p>}</Card>
        <Card className="p-5"><p className="mb-2 flex items-center gap-2 font-bold"><Layers className="size-4" />Memorização</p><p className="text-sm text-muted">Peça ao Mentor: “Crie 20 flashcards sobre {s.topics[0]?.name}”.</p></Card>
      </div>
    </div>
  </div>;
}
