import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PenLine, Sparkles, RefreshCw, CheckCircle2, Lightbulb, ArrowRight } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Button, Textarea, Badge, EmptyState, toast } from '@/components/ui';
import { SpeakButton } from '@/components/LessonView';
import { fmtDate } from '@/lib/utils';
import { useContest, useLanguage } from '@/hooks/useContest';

/** Temas padrão (inglês); cada idioma pode trazer os seus em contest.info.writingPrompts. */
const DEFAULT_PROMPTS = [
  'Introduce yourself: your name, where you live, what you do and why you are learning English.',
  'Describe your daily routine from the moment you wake up until you go to bed.',
  'Write about your last weekend: where you went and what you did.',
  'What are your plans for next year? Use “going to” and “will”.',
  'Write a short email to a coworker asking for a report and suggesting a meeting time.',
  'Describe your city: what there is to do, the weather and what you like about it.',
  'Write about a person you admire and why.',
  'Describe your dream trip: where you want to go, with whom and what you want to see.',
];
interface Review { corrected: string; score: number; level: string; errors: Array<{ original: string; correction: string; explanation: string }>; strengths: string; tip: string }
interface Past { id: number; theme: string; body: string; word_count: number; created_at: string; score: number | null; criteria: (Partial<Review> & { kind?: string }) | null; feedback: string | null }

function ReviewCard({ r }: { r: Review }) {
  const L = useLanguage();
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-2"><Badge>{`Nota ${r.score.toLocaleString('pt-BR')}/10`}</Badge><Badge variant="muted">Nível estimado {r.level}</Badge><Badge variant={r.errors.length ? 'warning' : 'success'}>{r.errors.length ? `${r.errors.length} ajuste(s)` : 'Sem erros'}</Badge></div>
    {r.errors.length > 0 && <div className="divide-y divide-border rounded-xl border border-border">{r.errors.map((e, k) => <div key={k} className="p-3 text-sm">
      <p><span className="rounded bg-red-500/15 px-1 text-red-800 line-through dark:text-red-200" lang={L.html}>{e.original}</span> <ArrowRight className="mx-1 inline size-3.5 text-muted" /> <span className="rounded bg-emerald-500/15 px-1 font-semibold text-emerald-800 dark:text-emerald-200" lang={L.html}>{e.correction}</span></p>
      <p className="mt-1 text-muted">{e.explanation}</p></div>)}</div>}
    <div><p className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">Seu texto corrigido <SpeakButton text={r.corrected} label="Ouvir" /></p>
      <p className="rounded-xl bg-surface-2 p-3 leading-relaxed" lang={L.html}>{r.corrected}</p></div>
    {r.strengths && <p className="flex gap-2 text-sm"><CheckCircle2 className="size-4 shrink-0 text-emerald-600" />{r.strengths}</p>}
    {r.tip && <p className="flex gap-2 rounded-xl bg-amber-500/10 p-3 text-sm"><Lightbulb className="size-4 shrink-0 text-amber-600" />{r.tip}</p>}
  </div>;
}

/** Escrita no idioma: o aluno escreve, a IA corrige e explica cada erro em português (área de idiomas). */
export default function Writing() {
  const qc = useQueryClient(); const L = useLanguage(); const { active } = useContest();
  const PROMPTS = (active?.info?.writingPrompts as string[] | undefined) ?? DEFAULT_PROMPTS;
  const [pi, setPi] = useState(0); const [text, setText] = useState('');
  const past = useQuery({ queryKey: ['writing'], queryFn: () => api<Past[]>('/ai/writing') });
  const send = useMutation({ mutationFn: () => post<Review & { id: number }>('/ai/writing', { prompt: PROMPTS[pi], text }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['writing'] }), onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return <div>
    <PageHeader icon={PenLine} title="Escrita com correção" description={`Escreva em ${L.name} sobre o tema. A IA aponta cada erro, explica em português e mostra seu texto corrigido. Comece com 3 a 6 frases.`} />
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <Card className="p-5">
        <div className="flex items-start gap-2"><p className="flex-1 font-bold" lang={L.html}>{PROMPTS[pi]}</p>
          <Button size="sm" variant="ghost" onClick={() => { setPi((pi + 1) % PROMPTS.length); send.reset(); }} title="Outro tema"><RefreshCw />Outro tema</Button></div>
        <Textarea className="mt-3" rows={8} lang={L.html} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Escreva em ${L.name}… (não se preocupe com erros: é para isso que serve a correção)`} disabled={send.isPending} />
        <div className="mt-3 flex items-center gap-3"><span className="text-xs text-muted">{words} palavra(s)</span>
          <Button className="ml-auto" variant="accent" disabled={words < 4 || send.isPending} loading={send.isPending} onClick={() => send.mutate()}><Sparkles />Corrigir</Button>
          {send.data && <Button variant="outline" onClick={() => { setText(''); send.reset(); }}>Escrever outro</Button>}</div>
        {send.data && <div className="mt-5 border-t border-border pt-5 animate-fade-in"><ReviewCard r={send.data} /></div>}
      </Card>
      <div>
        <p className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">Seus textos</p>
        {!past.data?.length ? <EmptyState icon={PenLine} title="Nenhum texto ainda" description="Seus textos corrigidos ficam salvos aqui para você ver a evolução." /> :
          <div className="space-y-3">{past.data.map((p) => <details key={p.id} className="rounded-2xl border border-border bg-surface p-4">
            <summary className="cursor-pointer list-none"><p className="line-clamp-1 text-sm font-semibold" lang={L.html}>{p.theme}</p>
              <p className="mt-1 text-xs text-muted">{fmtDate(p.created_at, { day: '2-digit', month: 'short' })} · {p.word_count} palavras{p.score != null ? ` · nota ${Number(p.score).toLocaleString('pt-BR')}` : ' · sem correção'}</p></summary>
            <p className="mt-3 rounded-lg bg-surface-2 p-2 text-sm" lang={L.html}>{p.body}</p>
            {p.criteria?.kind === 'english' && <div className="mt-3"><ReviewCard r={{ corrected: p.criteria.corrected ?? '', score: Number(p.score ?? 0), level: p.criteria.level ?? '—', errors: p.criteria.errors ?? [], strengths: p.criteria.strengths ?? '', tip: p.feedback ?? '' }} /></div>}
          </details>)}</div>}
      </div>
    </div>
  </div>;
}
