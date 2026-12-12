import { useQuery, useMutation } from '@tanstack/react-query';
import { useContest } from '@/hooks/useContest';
import { useNavigate } from 'react-router';
import { FileClock, ExternalLink, PlayCircle } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Badge, Button, PageLoader, EmptyState, toast } from '@/components/ui';

interface Exam { id: number; slug: string; name: string; year: number; status: string; institution: string; acronym: string; board: string | null; positions: Array<{ id: number; name: string }> | null;
  papers: Array<{ id: number; title: string; year: number; status: string; totalQuestions: number | null; durationMinutes: number | null; sourceUrl: string | null; imported: number }>; notices: Array<{ id: number; title: string; url: string | null; kind: string }> }

export default function PastExams() {
  const { active } = useContest();
  const nav = useNavigate();
  const q = useQuery({ queryKey: ['exams'], queryFn: () => api<Exam[]>('/exams') });
  const start = useMutation({ mutationFn: (paperId: number) => post<{ id: number }>('/simulations', { source: 'paper', examPaperId: paperId, count: 120 }), onSuccess: (s) => nav(`/simulados/${s.id}`), onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  if (q.isLoading) return <PageLoader />;
  return <div>
    <PageHeader icon={FileClock} title="Provas anteriores" description={active?.kind === 'prefeitura' ? `${active.organization} — ${active.board ?? ''}. Questões oficiais só entram após importação de cadernos e gabaritos oficiais (inclusive de provas anteriores da mesma banca).` : 'Concursos do Banco do Brasil e da Caixa (Cesgranrio). Questões oficiais só aparecem após importação e validação do caderno e do gabarito definitivo.'} />
    <Card className="mb-6 border-amber-500/30 bg-amber-500/5 p-4 text-sm">
      <b>Como as provas entram:</b> cadernos e gabaritos oficiais são importados com <code>npm run import:exams</code> a partir de arquivos obtidos nas fontes oficiais (site da banca), preservando ano, cargo, versão do caderno, anulações e alterações de gabarito. Nenhuma questão oficial é inventada. Veja <code>docs/IMPORTAR-PROVAS.md</code>.
    </Card>
    <div className="grid gap-4 lg:grid-cols-2">{q.data?.map((e) => <Card key={e.id} className="p-5">
      <div className="flex flex-wrap items-center gap-2"><Badge variant="navy">{e.acronym}</Badge>{e.board && <Badge variant="muted">{e.board}</Badge>}<Badge variant={e.status === 'expected' ? 'gold' : 'muted'}>{e.status === 'expected' ? 'Alvo' : e.year}</Badge></div>
      <p className="mt-2 font-bold">{e.name}</p>
      {e.positions && <p className="text-xs text-muted">{e.positions.map((p) => p.name).join(' · ')}</p>}
      <div className="mt-4 space-y-2">{e.papers.length ? e.papers.map((p) => <div key={p.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
        <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{p.title}</p><p className="text-xs text-muted">{p.imported} questões importadas{p.durationMinutes ? ` · ${Math.round(p.durationMinutes / 60)}h` : ''} · {p.status}</p></div>
        {p.sourceUrl && <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-primary" aria-label="Fonte oficial"><ExternalLink className="size-4" /></a>}
        <Button size="sm" disabled={!p.imported} onClick={() => start.mutate(p.id)} loading={start.isPending}><PlayCircle />Fazer</Button>
      </div>) : <p className="rounded-xl bg-surface-2 p-3 text-xs text-muted">Nenhum caderno importado ainda para este concurso.</p>}</div>
    </Card>)}</div>
    {!q.data?.length && <EmptyState title="Sem concursos cadastrados" />}
  </div>;
}
