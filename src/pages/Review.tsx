import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Repeat, CalendarDays, PartyPopper, Layers } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Button, Badge, PageLoader, EmptyState, Progress, Tabs, TabsList, TabsTrigger, TabsContent, toast } from '@/components/ui';
import { Markdown, Latex } from '@/components/Markdown';
import { cn, fmtInterval } from '@/lib/utils';
import { useActivityFeedback, type ActivityResult } from '@/hooks/useActivityFeedback';

type Base = { id: number; intervals: Record<number, number>; state: number };
type CardItem = Base & { item_type: 'flashcard'; front: string; back: string; deck: string };
type SchedItem = Base & { item_type: 'question' | 'formula' | 'glossary' | 'topic'; content: { front: string; back?: string; latex?: boolean; detail?: string; options?: Array<{ label: string; text: string }>; answer?: string } | null };
type Item = CardItem | SchedItem;
const RATINGS = [{ r: 1, label: 'Esqueci', cls: 'border-red-500/40 hover:bg-red-500/10 text-red-600' }, { r: 2, label: 'Difícil', cls: 'border-amber-500/40 hover:bg-amber-500/10 text-amber-600' }, { r: 3, label: 'Bom', cls: 'border-emerald-500/40 hover:bg-emerald-500/10 text-emerald-600' }, { r: 4, label: 'Fácil', cls: 'border-sky-500/40 hover:bg-sky-500/10 text-sky-600' }] as const;
const TYPE_LABEL = { flashcard: 'Flashcard', question: 'Questão errada', formula: 'Fórmula', glossary: 'Conceito', topic: 'Tópico' };

function Calendar() {
  const q = useQuery({ queryKey: ['review-calendar'], queryFn: () => api<Array<{ day: string; cards: number; items: number; done: number }>>('/review/calendar') });
  if (q.isLoading) return <PageLoader />;
  const max = Math.max(1, ...(q.data ?? []).map((d) => Number(d.cards) + Number(d.items) + Number(d.done)));
  const today = new Date().toISOString().slice(0, 10);
  return <Card className="p-5"><p className="mb-1 font-bold">Calendário de revisões</p><p className="mb-4 text-sm text-muted">Últimos 14 dias (feitas) e próximos 30 dias (previstas pelo FSRS)</p>
    <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(15,minmax(0,1fr))]">{q.data?.map((d) => { const future = Number(d.cards) + Number(d.items); const v = d.day <= today ? Number(d.done) : future;
      return <div key={d.day} title={`${d.day}: ${d.day < today ? `${d.done} feitas` : `${future} previstas`}`} className={cn('flex aspect-square flex-col items-center justify-center rounded-lg text-[10px]', d.day === today && 'ring-2 ring-primary')}
        style={{ background: v ? `color-mix(in oklab, ${d.day < today ? '#10b981' : '#0f4c5c'} ${15 + (v / max) * 70}%, transparent)` : 'var(--surface-2)' }}>
        <span className="font-semibold">{d.day.slice(8)}</span><span className="text-muted">{v || ''}</span></div>; })}</div>
    <div className="mt-3 flex gap-4 text-xs text-muted"><span className="flex items-center gap-1"><span className="size-3 rounded bg-emerald-500/60" />feitas</span><span className="flex items-center gap-1"><span className="size-3 rounded bg-petrol/60" />previstas</span></div>
  </Card>;
}

export default function Review() {
  const qc = useQueryClient(); const feedback = useActivityFeedback();
  const q = useQuery({ queryKey: ['review-queue'], queryFn: () => api<{ cards: CardItem[]; items: SchedItem[]; newRemainingToday: number }>('/review/queue'), refetchOnWindowFocus: false });
  const queue: Item[] = useMemo(() => q.data ? [...q.data.items.map((i) => ({ ...i })), ...q.data.cards.map((c) => ({ ...c, item_type: 'flashcard' as const }))] : [], [q.data]);
  const [pos, setPos] = useState(0); const [flipped, setFlipped] = useState(false); const [shownAt, setShownAt] = useState(Date.now()); const [done, setDone] = useState(0);
  useEffect(() => { setPos(0); setDone(0); }, [q.data]);
  const rate = useMutation({
    mutationFn: ({ item, rating }: { item: Item; rating: number }) => item.item_type === 'flashcard' ? post<{ activity: ActivityResult }>(`/cards/${item.id}/review`, { rating, durationMs: Date.now() - shownAt }) : post<{ activity: ActivityResult }>(`/review-items/${item.id}/rate`, { rating }),
    onSuccess: (r) => { if (r.activity.completedMissions.length || r.activity.unlocked.length) feedback(r.activity); },
    onError: (e) => toast('Falha ao salvar a revisão', { tone: 'error', description: (e as Error).message }),
  });
  const cur = queue[pos];
  const answer = (rating: number) => { if (!cur) return; rate.mutate({ item: cur, rating }); setFlipped(false); setShownAt(Date.now()); setDone((d) => d + 1); setPos((p) => p + 1); if (pos + 1 >= queue.length) qc.invalidateQueries({ queryKey: ['dashboard'] }); };
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'INPUT') return; if (e.key === ' ') { e.preventDefault(); setFlipped(true); } if (flipped && ['1', '2', '3', '4'].includes(e.key)) answer(Number(e.key)); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });
  const front = cur ? (cur.item_type === 'flashcard' ? cur.front : cur.content?.front ?? '') : '';
  const back = cur ? (cur.item_type === 'flashcard' ? cur.back : cur.item_type === 'question' ? `**Gabarito: ${cur.content?.answer}**` : cur.content?.back ?? '') : '';
  return <div>
    <PageHeader icon={Repeat} title="Revisão espaçada" description="Algoritmo FSRS calculado no servidor (sem IA). Classifique sua lembrança: Esqueci, Difícil, Bom ou Fácil." actions={<Button asChild variant="outline"><Link to="/flashcards"><Layers />Baralhos</Link></Button>} />
    <Tabs defaultValue="revisar"><TabsList className="mb-4"><TabsTrigger value="revisar">Revisar agora</TabsTrigger><TabsTrigger value="calendario"><CalendarDays className="mr-1 inline size-4" />Calendário</TabsTrigger></TabsList>
      <TabsContent value="revisar">
        {q.isLoading ? <PageLoader /> : !cur ? (done > 0 ? <EmptyState icon={PartyPopper} title={`Sessão concluída: ${done} revisões!`} description="As próximas revisões foram agendadas no momento ideal." action={<Button onClick={() => q.refetch()}>Verificar novamente</Button>} />
          : <EmptyState icon={Repeat} title="Nada para revisar agora" description={<>Crie flashcards em <Link className="text-primary underline" to="/flashcards">Flashcards</Link> ou peça ao Mentor IA. Questões erradas entram automaticamente.</>} />) :
        <div className="mx-auto max-w-2xl">
          <div className="mb-3 flex items-center gap-3 text-sm"><Progress value={(pos / queue.length) * 100} /><span className="shrink-0 tabular-nums text-muted">{pos + 1}/{queue.length}</span></div>
          <div className="card-flip">
            <div className={cn('card-flip-inner relative min-h-72', flipped && 'flipped')}>
              <Card className="card-face absolute inset-0 flex flex-col p-6 sm:p-8" onClick={() => setFlipped(true)}>
                <div className="flex gap-2"><Badge variant="muted">{TYPE_LABEL[cur.item_type]}</Badge>{cur.item_type === 'flashcard' && <span className="text-xs text-muted">{cur.deck}</span>}{cur.state === 0 && <Badge variant="gold">novo</Badge>}</div>
                <div className="flex flex-1 items-center justify-center py-6 text-center text-lg font-semibold"><Markdown text={front} /></div>
                {cur.item_type === 'question' && cur.content?.options && <div className="space-y-1 text-left text-sm">{cur.content.options.map((o) => <p key={o.label}><b>{o.label})</b> {o.text}</p>)}</div>}
                <p className="mt-4 text-center text-xs text-muted">Toque ou pressione espaço para ver a resposta</p>
              </Card>
              <Card className="card-face card-back absolute inset-0 flex flex-col overflow-y-auto p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-wide text-muted">Resposta</p>
                <div className="flex flex-1 items-center justify-center py-6 text-center text-lg">{cur.item_type === 'formula' && cur.content?.latex ? <Latex src={back} block /> : <Markdown text={back} />}</div>
                {cur.item_type === 'formula' && cur.content?.detail && <p className="text-center text-sm text-muted">{cur.content.detail}</p>}
              </Card>
            </div>
          </div>
          <div className={cn('mt-4 grid grid-cols-4 gap-2 transition', !flipped && 'pointer-events-none opacity-30')}>
            {RATINGS.map((b) => <button key={b.r} onClick={() => answer(b.r)} className={cn('rounded-xl border bg-surface px-2 py-3 text-center text-sm font-bold transition', b.cls)}>
              {b.label}<span className="block text-[11px] font-medium text-muted">{fmtInterval(cur.intervals?.[b.r] ?? 0)}</span><span className="hidden text-[10px] text-muted sm:block">tecla {b.r}</span></button>)}
          </div>
        </div>}
      </TabsContent>
      <TabsContent value="calendario"><Calendar /></TabsContent>
    </Tabs>
  </div>;
}
