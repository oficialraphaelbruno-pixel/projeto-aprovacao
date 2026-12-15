import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GraduationCap, ArrowRight, CheckCircle2, XCircle, RotateCcw, Play } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Button, Badge, Progress, PageLoader, EmptyState } from '@/components/ui';
import { useLanguage } from '@/hooks/useContest';
import { useActivityFeedback, type ActivityResult } from '@/hooks/useActivityFeedback';
import { fmtDate, cn } from '@/lib/utils';

interface Item { id: string; level: string; prompt: string; options: string[] }
interface Last { level: string; correct: number; total: number; created_at: string }
interface Result { level: string; correct: number; total: number; byLevel: Record<string, { correct: number; total: number }>; review: Array<{ id: string; level: string; prompt: string; answer: string; given: string | null; correct: boolean; tip: string }>; start: { slug: string; name: string } | null; activity: ActivityResult }

const LEVEL_TEXT: Record<string, string> = {
  Iniciante: 'Você está começando do zero — ótimo! A trilha começa pelo básico, no seu ritmo.',
  A1: 'Você entende e usa frases muito simples do dia a dia. Hora de ganhar vocabulário e segurança.',
  A2: 'Você se vira em situações comuns (compras, apresentações, rotina). Próximo passo: falar com mais fluidez.',
  B1: 'Você se comunica na maioria das situações e entende o essencial. Foco em fluência e precisão.',
  B2: 'Você conversa com naturalidade sobre vários assuntos. Foco em nuances, expressões e velocidade.',
};

/** Teste de nivelamento: perguntas de múltipla escolha por nível; o servidor corrige (sem IA). */
export default function Placement() {
  const L = useLanguage(); const qc = useQueryClient(); const feedback = useActivityFeedback();
  const q = useQuery({ queryKey: ['placement'], queryFn: () => api<{ available: boolean; items: Item[]; last: Last | null }>('/placement') });
  const [started, setStarted] = useState(false); const [i, setI] = useState(0); const [answers, setAnswers] = useState<Record<string, string>>({});
  const send = useMutation({ mutationFn: () => post<Result>('/placement', { answers }), onSuccess: (r) => { feedback(r.activity, 20); qc.invalidateQueries({ queryKey: ['placement'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); } });
  if (q.isLoading) return <PageLoader />;
  if (!q.data?.available) return <EmptyState icon={GraduationCap} title="Sem teste de nivelamento nesta área" description="O teste está disponível nas áreas de idiomas." />;
  const items = q.data.items; const cur = items[i];
  const reset = () => { setStarted(true); setI(0); setAnswers({}); send.reset(); void q.refetch(); };

  if (send.data) {
    const r = send.data;
    return <div className="mx-auto max-w-3xl">
      <PageHeader icon={GraduationCap} title="Resultado do nivelamento" description={`${L.name[0].toUpperCase()}${L.name.slice(1)} · ${r.correct} de ${r.total} acertos`} />
      <Card className="p-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-muted">Seu nível</p>
        <p className="mt-1 text-5xl font-extrabold text-primary">{r.level}</p>
        <p className="mx-auto mt-3 max-w-lg text-sm">{LEVEL_TEXT[r.level] ?? ''}</p>
        <div className="mx-auto mt-5 grid max-w-md gap-2 text-left">{Object.entries(r.byLevel).map(([lv, v]) => <div key={lv} className="flex items-center gap-3 text-sm">
          <span className="w-8 font-bold">{lv}</span><Progress value={(v.correct / v.total) * 100} className="flex-1" /><span className="w-12 text-right tabular-nums text-muted">{v.correct}/{v.total}</span></div>)}</div>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {r.start && <Button asChild variant="accent"><Link to={`/trilhas/${r.start.slug}`}><Play />Começar por: {r.start.name}</Link></Button>}
          <Button variant="outline" onClick={reset}><RotateCcw />Refazer depois</Button>
        </div>
      </Card>
      <p className="mb-2 mt-6 text-sm font-bold uppercase tracking-wider text-muted">Revisão das respostas</p>
      <div className="space-y-2">{r.review.map((x) => <Card key={x.id} className="flex gap-3 p-3 text-sm">
        {x.correct ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" />}
        <div className="min-w-0"><p><Badge variant="muted" className="mr-2">{x.level}</Badge><span lang={L.html}>{x.prompt}</span></p>
          {!x.correct && <p className="mt-1 text-muted">Resposta: <b lang={L.html}>{x.answer}</b>{x.given ? <> · você marcou <span lang={L.html}>{x.given}</span></> : ' · sem resposta'}</p>}
          <p className="mt-0.5 text-xs text-muted">{x.tip}</p></div>
      </Card>)}</div>
    </div>;
  }

  if (!started) return <div className="mx-auto max-w-2xl">
    <PageHeader icon={GraduationCap} title={`Teste de nivelamento · ${L.name}`} description="Perguntas rápidas, do básico ao avançado. Responda sem consultar — se não souber, pule. O resultado ajusta a sua trilha." />
    <Card className="p-6">
      <ul className="space-y-2 text-sm"><li>• {items.length} perguntas de múltipla escolha, cerca de 5 minutos.</li><li>• A correção é automática (sem IA) e fica salva no seu progresso.</li><li>• Você pode refazer o teste quando quiser para medir a evolução.</li></ul>
      {q.data.last && <p className="mt-4 rounded-xl bg-surface-2 p-3 text-sm">Último resultado: <b>{q.data.last.level}</b> ({q.data.last.correct}/{q.data.last.total}) em {fmtDate(q.data.last.created_at, { day: '2-digit', month: 'short', year: 'numeric' })}</p>}
      <Button className="mt-5" variant="accent" onClick={() => setStarted(true)}><Play />Começar o teste</Button>
    </Card>
  </div>;

  const pick = (o: string) => { setAnswers({ ...answers, [cur.id]: o }); if (i + 1 < items.length) setI(i + 1); };
  const answered = Object.keys(answers).length;
  return <div className="mx-auto max-w-2xl">
    <div className="mb-3 flex items-center gap-3 text-sm"><Badge variant="muted">{i + 1}/{items.length}</Badge><Progress value={(answered / items.length) * 100} className="flex-1" /></div>
    <Card className="p-6">
      <p className="mb-5 text-lg font-semibold leading-relaxed" lang={L.html}>{cur.prompt}</p>
      <div className="grid gap-2">{cur.options.map((o) => <button key={o} onClick={() => pick(o)} lang={L.html}
        className={cn('rounded-xl border-2 p-3 text-left font-medium transition hover:border-primary', answers[cur.id] === o ? 'border-primary bg-primary/10' : 'border-border bg-surface')}>{o}</button>)}</div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Voltar</Button>
        {i + 1 < items.length && <Button variant="ghost" onClick={() => setI(i + 1)}>Pular</Button>}
        <Button className="ml-auto" variant={i + 1 === items.length ? 'accent' : 'outline'} disabled={answered < Math.ceil(items.length / 2)} loading={send.isPending} onClick={() => send.mutate()}>Ver meu nível<ArrowRight /></Button>
      </div>
      {send.error && <p className="mt-3 text-sm text-red-600">{(send.error as Error).message}</p>}
      <p className="mt-3 text-xs text-muted">{answered} de {items.length} respondidas · é preciso responder pelo menos metade.</p>
    </Card>
  </div>;
}
