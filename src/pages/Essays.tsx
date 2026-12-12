import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PenLine, Sparkles, Save } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Button, Input, Textarea, Field, Badge, EmptyState, PageLoader, Progress, toast } from '@/components/ui';
import { Markdown } from '@/components/Markdown';
import { fmtDate } from '@/lib/utils';
import { useContest } from '@/hooks/useContest';

interface Essay { id: number; theme: string; body: string; word_count: number; created_at: string; review: { score: number; criteria: Array<{ name: string; score: number; max: number; comment: string }>; feedback: string } | null }
const SL_THEMES = ['A importância da eficiência na gestão pública municipal', 'Transparência e participação social na administração pública', 'Inclusão e acessibilidade nos serviços públicos municipais', 'Os desafios da transformação digital nas prefeituras', 'Planejamento e responsabilidade fiscal nos municípios brasileiros'];
const BB_THEMES = ['Inclusão financeira e o papel dos bancos digitais no Brasil', 'Educação financeira como instrumento de cidadania', 'Os desafios da segurança cibernética no sistema bancário', 'Sustentabilidade e crédito: o papel dos bancos na transição verde', 'Inteligência artificial no atendimento bancário: oportunidades e riscos'];

export default function Essays() {
  const { active } = useContest(); const THEMES = active?.kind === 'prefeitura' ? SL_THEMES : BB_THEMES;
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['essays'], queryFn: () => api<Essay[]>('/essays') });
  const [theme, setTheme] = useState(''); const [body, setBody] = useState(''); const [sel, setSel] = useState<number | null>(null);
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const save = useMutation({ mutationFn: () => post<Essay>('/essays', { theme, body }), onSuccess: (e) => { qc.invalidateQueries({ queryKey: ['essays'] }); setSel(e.id); setBody(''); toast('Redação salva', { tone: 'success' }); }, onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  const review = useMutation({ mutationFn: (id: number) => post(`/ai/essays/${id}/review`), onSuccess: () => { qc.invalidateQueries({ queryKey: ['essays'] }); toast('Correção concluída', { tone: 'success' }); }, onError: (e) => toast('Correção indisponível', { tone: 'error', description: (e as Error).message }) });
  const current = list.data?.find((e) => e.id === sel);
  return <div>
    <PageHeader icon={PenLine} title="Central de redação" description="Escreva dissertações no padrão do seu concurso e receba correção por critérios com IA (nota estimada, não oficial)." />
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card className="p-5">
        <Field label="Tema"><Input value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="Digite ou escolha um tema abaixo" /></Field>
        <div className="mt-2 flex flex-wrap gap-1.5">{THEMES.map((t) => <button key={t} onClick={() => setTheme(t)} className="rounded-full bg-surface-2 px-2.5 py-1 text-xs hover:bg-primary/10 hover:text-primary">{t}</button>)}</div>
        <Textarea className="mt-4 min-h-80 font-[450] leading-relaxed" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Introdução, desenvolvimento (2 parágrafos) e conclusão com proposta…" />
        <div className="mt-3 flex items-center justify-between"><span className="text-xs text-muted">{words} palavras · recomendado: 20–30 linhas</span>
          <Button onClick={() => save.mutate()} disabled={theme.length < 3 || words < 15} loading={save.isPending}><Save />Salvar redação</Button></div>
      </Card>
      <div className="space-y-3"><p className="font-bold">Minhas redações</p>
        {list.isLoading ? <PageLoader /> : !list.data?.length ? <EmptyState icon={PenLine} title="Nenhuma redação" /> : list.data.map((e) => <button key={e.id} className="block w-full text-left" onClick={() => setSel(e.id)}>
          <Card className={`p-4 ${sel === e.id ? 'border-primary' : ''}`}><p className="line-clamp-2 text-sm font-semibold">{e.theme}</p><p className="mt-1 text-xs text-muted">{fmtDate(e.created_at)} · {e.word_count} palavras</p>
            {e.review ? <Badge variant="success" className="mt-2">Nota {e.review.score}</Badge> : <Badge variant="muted" className="mt-2">Sem correção</Badge>}</Card></button>)}
      </div>
    </div>
    {current && <Card className="mt-6 p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><p className="text-lg font-bold">{current.theme}</p>
      {!current.review && <Button variant="accent" onClick={() => review.mutate(current.id)} loading={review.isPending}><Sparkles />Corrigir com IA</Button>}</div>
      <div className="grid gap-6 lg:grid-cols-2"><p className="whitespace-pre-wrap text-sm leading-relaxed">{current.body}</p>
        {current.review ? <div><p className="text-3xl font-extrabold">{current.review.score}<span className="text-base text-muted">/100</span></p>
          <div className="my-4 space-y-3">{current.review.criteria.map((c) => <div key={c.name}><div className="flex justify-between text-sm"><span className="font-medium">{c.name}</span><span>{c.score}/{c.max}</span></div><Progress value={(c.score / c.max) * 100} className="mt-1" /><p className="mt-1 text-xs text-muted">{c.comment}</p></div>)}</div>
          <Markdown text={current.review.feedback} className="text-sm" /></div> : <p className="text-sm text-muted">Clique em “Corrigir com IA” para receber a avaliação por critérios.</p>}</div>
    </Card>}
  </div>;
}
