import { useSearchParams, Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ListChecks, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { PageHeader, Select, Input, Button, EmptyState, PageLoader, ErrorState } from '@/components/ui';
import { QuestionCard, type QuestionItem } from '@/components/QuestionCard';
import { useSubjects } from '@/hooks/useSubjects';
import { GenerateQuestionsDialog } from '@/features/GenerateQuestions';

export default function Questions() {
  const [p, setP] = useSearchParams();
  const subjects = useSubjects();
  const qs = p.toString();
  const q = useQuery({ queryKey: ['questions', qs], queryFn: () => api<{ items: QuestionItem[]; total: number; page: number; size: number }>(`/questions?${qs}`) });
  const set = (k: string, v: string) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); n.delete('page'); setP(n); };
  const page = Number(p.get('page') ?? 1);
  const totalPages = q.data ? Math.max(1, Math.ceil(q.data.total / q.data.size)) : 1;
  const subj = subjects.data?.find((s) => s.slug === p.get('disciplina'));
  return <div>
    <PageHeader icon={ListChecks} title="Banco de questões" description="Questões oficiais de provas anteriores e questões inéditas geradas por IA, sempre identificadas separadamente." actions={<GenerateQuestionsDialog defaultSubject={p.get('disciplina') ?? undefined} />} />
    <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
      <Select value={p.get('disciplina') ?? ''} onChange={(e) => { const n = new URLSearchParams(p); if (e.target.value) n.set('disciplina', e.target.value); else n.delete('disciplina'); n.delete('topico'); n.delete('page'); setP(n); }} aria-label="Disciplina">
        <option value="">Todas as disciplinas</option>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select>
      <Select value={p.get('topico') ?? ''} onChange={(e) => set('topico', e.target.value)} disabled={!subj} aria-label="Tópico"><option value="">Todos os tópicos</option>{subj?.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
      <Select value={p.get('origem') ?? ''} onChange={(e) => set('origem', e.target.value)} aria-label="Origem"><option value="">Todas as origens</option><option value="official">Oficiais</option><option value="ai">Inéditas (IA)</option><option value="manual">Autorais</option></Select>
      <Select value={p.get('status') ?? ''} onChange={(e) => set('status', e.target.value)} aria-label="Situação"><option value="">Todas</option><option value="nao-resolvidas">Não resolvidas</option><option value="erradas">Que errei</option><option value="favoritas">Favoritas</option></Select>
      <Select value={p.get('ordem') ?? ''} onChange={(e) => set('ordem', e.target.value)} aria-label="Ordem"><option value="">Mais recentes</option><option value="aleatoria">Aleatória</option></Select>
      <Input defaultValue={p.get('busca') ?? ''} placeholder="Buscar no enunciado" onKeyDown={(e) => { if (e.key === 'Enter') set('busca', (e.target as HTMLInputElement).value); }} aria-label="Buscar" />
    </div>
    {q.isLoading ? <PageLoader /> : q.error ? <ErrorState error={q.error} retry={() => q.refetch()} /> : !q.data?.items.length ?
      <EmptyState icon={ListChecks} title="Nenhuma questão para esses filtros" description={<>Questões oficiais entram pelo importador de provas (<Link to="/provas-anteriores" className="text-primary underline">Provas anteriores</Link>). Você também pode gerar questões inéditas com a IA — elas ficam marcadas como “Inédita · IA”.</>} action={<GenerateQuestionsDialog defaultSubject={p.get('disciplina') ?? undefined} trigger={<Button variant="accent"><Sparkles />Gerar questões inéditas</Button>} />} /> :
      <div className="space-y-4">
        <p className="text-sm text-muted">{q.data.total} questão(ões)</p>
        {q.data.items.map((it, i) => <QuestionCard key={it.id} q={it} index={(page - 1) * q.data!.size + i + 1} />)}
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => { const n = new URLSearchParams(p); n.set('page', String(page - 1)); setP(n); scrollTo(0, 0); }}><ChevronLeft />Anterior</Button>
          <span className="text-sm">{page} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => { const n = new URLSearchParams(p); n.set('page', String(page + 1)); setP(n); scrollTo(0, 0); }}>Próxima<ChevronRight /></Button>
        </div>
      </div>}
  </div>;
}
