import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Star, Lightbulb, CheckCircle2, XCircle, MessageSquare, Bot } from 'lucide-react';
import { post } from '@/lib/api';
import { Badge, Button, Card, Textarea, toast } from './ui';
import { Markdown } from './Markdown';
import { cn } from '@/lib/utils';
import { useActivityFeedback, type ActivityResult } from '@/hooks/useActivityFeedback';

export interface QuestionItem {
  id: number; statement: string; origin: 'official' | 'ai' | 'manual'; difficulty: number; status?: string; subject: string; color?: string; topic?: string | null; paper?: string | null; year?: number | null; number_in_paper?: number | null;
  options: Array<{ label: string; text: string }>; last_attempt?: { selected_label: string; is_correct: boolean } | null; favorite?: boolean;
}
export const ORIGIN_BADGE = { official: { label: 'Oficial', variant: 'navy' }, ai: { label: 'Inédita · IA', variant: 'gold' }, manual: { label: 'Autoral', variant: 'muted' } } as const;

export function QuestionCard({ q, index, onAnswered }: { q: QuestionItem; index?: number; onAnswered?: (correct: boolean) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<{ isCorrect: boolean; correctLabel: string | null; annulled: boolean; explanation: { body: string } | null } | null>(null);
  const [fav, setFav] = useState(Boolean(q.favorite));
  const [explain, setExplain] = useState<string | null>(null);
  const [comment, setComment] = useState(''); const [showComment, setShowComment] = useState(false);
  const [start] = useState(() => Date.now());
  const feedback = useActivityFeedback();
  const answer = useMutation({
    mutationFn: (label: string) => post<{ isCorrect: boolean; correctLabel: string | null; annulled: boolean; explanation: { body: string } | null; activity: ActivityResult }>(`/questions/${q.id}/answer`, { label, timeMs: Date.now() - start }),
    onSuccess: (r) => { setResult(r); feedback(r.activity, r.isCorrect ? 10 : 2); onAnswered?.(r.isCorrect); if (r.explanation) setExplain(r.explanation.body); },
    onError: (e) => toast('Não foi possível registrar', { tone: 'error', description: (e as Error).message }),
  });
  const aiExplain = useMutation({ mutationFn: () => post<{ body: string }>(`/ai/questions/${q.id}/explain`), onSuccess: (r) => setExplain(r.body), onError: (e) => toast('Explicação indisponível', { tone: 'error', description: (e as Error).message }) });
  const ob = ORIGIN_BADGE[q.origin];
  return <Card className="p-5 animate-fade-in">
    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
      {index != null && <span className="font-bold text-muted">#{index}</span>}
      <Badge variant={ob.variant}>{ob.label}</Badge>
      <Badge variant="muted" style={q.color ? { color: q.color } : undefined}>{q.subject}</Badge>
      {q.topic && <span className="text-muted">{q.topic}</span>}
      {q.paper && <span className="text-muted">· {q.paper}{q.number_in_paper ? ` · Q${q.number_in_paper}` : ''}</span>}
      {q.status === 'annulled' && <Badge variant="warning">Anulada</Badge>}
      <button onClick={async () => { const r = await post<{ favorite: boolean }>(`/questions/${q.id}/favorite`); setFav(r.favorite); }} className="ml-auto rounded-lg p-1 hover:bg-surface-2" aria-label={fav ? 'Remover dos favoritos' : 'Favoritar'}>
        <Star className={cn('size-4', fav ? 'fill-amber-400 text-amber-400' : 'text-muted')} /></button>
    </div>
    <Markdown text={q.statement} className="text-[15px]" />
    <div className="mt-4 space-y-2">{q.options?.map((o) => {
      const isSel = selected === o.label; const isRight = result && o.label === result.correctLabel; const isWrong = result && isSel && !result.isCorrect;
      return <button key={o.label} disabled={!!result || answer.isPending} onClick={() => setSelected(o.label)}
        className={cn('flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition', isSel && !result ? 'border-primary bg-primary/5 ring-2 ring-primary/20' : 'border-border hover:border-primary/50',
          isRight && 'border-emerald-500 bg-emerald-500/10', isWrong && 'border-red-500 bg-red-500/10')}>
        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold', isSel ? 'border-primary bg-primary text-primary-fg' : 'border-border', isRight && 'border-emerald-600 bg-emerald-600 text-white', isWrong && 'border-red-600 bg-red-600 text-white')}>{o.label}</span>
        <span className="pt-0.5"><Markdown text={o.text} /></span>
      </button>; })}</div>
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {!result && <Button onClick={() => selected && answer.mutate(selected)} disabled={!selected} loading={answer.isPending}>Responder</Button>}
      {result && <p className={cn('flex items-center gap-1.5 text-sm font-semibold', result.isCorrect ? 'text-emerald-600' : 'text-red-600')}>{result.isCorrect ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
        {result.annulled ? 'Questão anulada — ponto atribuído.' : result.isCorrect ? 'Resposta correta!' : `Gabarito: ${result.correctLabel}. Adicionada ao Caderno de Erros.`}</p>}
      {result && !explain && <Button variant="outline" size="sm" onClick={() => aiExplain.mutate()} loading={aiExplain.isPending}><Bot />Explicar com o Mentor</Button>}
      {q.last_attempt && !result && <span className="text-xs text-muted">Última tentativa: {q.last_attempt.is_correct ? 'acertou' : `errou (${q.last_attempt.selected_label})`}</span>}
      <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setShowComment((s) => !s)}><MessageSquare />Anotar</Button>
    </div>
    {explain && <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4"><p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-primary"><Lightbulb className="size-3.5" />Explicação</p><Markdown text={explain} className="text-sm" /></div>}
    {showComment && <div className="mt-3 flex gap-2"><Textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Sua anotação sobre esta questão (privada)" />
      <Button size="sm" onClick={async () => { if (!comment.trim()) return; await post(`/questions/${q.id}/comments`, { body: comment }); setComment(''); setShowComment(false); toast('Anotação salva', { tone: 'success' }); }}>Salvar</Button></div>}
  </Card>;
}
