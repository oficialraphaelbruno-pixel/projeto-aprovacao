import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Plus, Trash2, Sparkles, PlayCircle } from 'lucide-react';
import { api, post, del } from '@/lib/api';
import { Card, PageHeader, Button, Badge, Input, Textarea, Field, Dialog, DialogContent, DialogTrigger, EmptyState, PageLoader, Select, toast } from '@/components/ui';
import { useSubjects } from '@/hooks/useSubjects';

interface Deck { id: number; title: string; description: string | null; subject: string | null; origin: string; total: number; due: number; new_cards: number }

function DeckCards({ deck }: { deck: Deck }) {
  const qc = useQueryClient(); const [front, setFront] = useState(''); const [back, setBack] = useState('');
  const cards = useQuery({ queryKey: ['deck-cards', deck.id], queryFn: () => api<Array<{ id: number; front: string; back: string; reps: number }>>(`/decks/${deck.id}/cards`) });
  const add = useMutation({ mutationFn: () => post(`/decks/${deck.id}/cards`, { front, back }), onSuccess: () => { setFront(''); setBack(''); qc.invalidateQueries({ queryKey: ['deck-cards', deck.id] }); qc.invalidateQueries({ queryKey: ['decks'] }); } });
  const rm = useMutation({ mutationFn: (id: number) => del(`/cards/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['deck-cards', deck.id] }) });
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-2"><Textarea rows={2} placeholder="Frente (pergunta)" value={front} onChange={(e) => setFront(e.target.value)} /><Textarea rows={2} placeholder="Verso (resposta)" value={back} onChange={(e) => setBack(e.target.value)} /></div>
    <Button size="sm" disabled={!front.trim() || !back.trim()} loading={add.isPending} onClick={() => add.mutate()}><Plus />Adicionar cartão</Button>
    <div className="max-h-80 divide-y divide-border overflow-y-auto rounded-xl border border-border">{cards.data?.map((c) => <div key={c.id} className="flex gap-2 p-3 text-sm"><div className="flex-1"><p className="font-medium">{c.front}</p><p className="text-muted">{c.back}</p></div>
      <button onClick={() => rm.mutate(c.id)} className="text-muted hover:text-danger" aria-label="Excluir cartão"><Trash2 className="size-4" /></button></div>)}</div>
  </div>;
}

export default function Decks() {
  const qc = useQueryClient(); const subjects = useSubjects();
  const decks = useQuery({ queryKey: ['decks'], queryFn: () => api<Deck[]>('/decks') });
  const [title, setTitle] = useState(''); const [subject, setSubject] = useState(''); const [open, setOpen] = useState(false);
  const [gen, setGen] = useState({ topic: '', subject: '', count: 15 }); const [genOpen, setGenOpen] = useState(false);
  const create = useMutation({ mutationFn: () => post('/decks', { title, subjectSlug: subject || undefined }), onSuccess: () => { setOpen(false); setTitle(''); qc.invalidateQueries({ queryKey: ['decks'] }); } });
  const generate = useMutation({ mutationFn: () => post<{ count: number; cached: boolean }>('/ai/generate/flashcards', { topic: gen.topic, subjectSlug: gen.subject || undefined, count: gen.count }),
    onSuccess: (r) => { toast(`${r.count} flashcards criados`, { tone: 'success', description: r.cached ? 'Reaproveitado do cache (sem custo).' : undefined }); setGenOpen(false); qc.invalidateQueries({ queryKey: ['decks'] }); },
    onError: (e) => toast('Geração indisponível', { tone: 'error', description: (e as Error).message }) });
  const rm = useMutation({ mutationFn: (id: number) => del(`/decks/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['decks'] }) });
  const [expanded, setExpanded] = useState<number | null>(null);
  return <div>
    <PageHeader icon={Layers} title="Flashcards" description="Baralhos manuais e gerados pelo Mentor IA. Todos entram na revisão espaçada (FSRS)." actions={<>
      <Dialog open={genOpen} onOpenChange={setGenOpen}><DialogTrigger asChild><Button variant="accent"><Sparkles />Gerar com IA</Button></DialogTrigger>
        <DialogContent title="Gerar flashcards com IA" description="Baseado nos trechos das suas apostilas. Resultados idênticos são reaproveitados sem novo custo.">
          <div className="space-y-3"><Field label="Tema"><Input value={gen.topic} onChange={(e) => setGen({ ...gen, topic: e.target.value })} placeholder="Ex.: Sistema Financeiro Nacional" /></Field>
            <Field label="Disciplina"><Select value={gen.subject} onChange={(e) => setGen({ ...gen, subject: e.target.value })}><option value="">Qualquer</option>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select></Field>
            <Field label="Quantidade"><Input type="number" min={3} max={40} value={gen.count} onChange={(e) => setGen({ ...gen, count: Number(e.target.value) })} /></Field>
            <Button className="w-full" variant="accent" disabled={gen.topic.trim().length < 2} loading={generate.isPending} onClick={() => generate.mutate()}>Gerar</Button></div></DialogContent></Dialog>
      <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button variant="outline"><Plus />Novo baralho</Button></DialogTrigger>
        <DialogContent title="Novo baralho"><div className="space-y-3"><Field label="Título"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Disciplina"><Select value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">—</option>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select></Field>
          <Button className="w-full" disabled={!title.trim()} loading={create.isPending} onClick={() => create.mutate()}>Criar</Button></div></DialogContent></Dialog>
      <Button asChild><Link to="/revisao"><PlayCircle />Revisar</Link></Button></>} />
    {decks.isLoading ? <PageLoader /> : !decks.data?.length ? <EmptyState icon={Layers} title="Nenhum baralho" description="Crie um baralho ou peça ao Mentor: “Crie 20 flashcards sobre Sistema Financeiro Nacional”." /> :
    <div className="space-y-3">{decks.data.map((d) => <Card key={d.id} className="p-5">
      <div className="flex flex-wrap items-center gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-bold">{d.title}</p>{d.origin === 'ai' && <Badge variant="gold">IA</Badge>}{d.subject && <Badge variant="muted">{d.subject}</Badge>}</div>
        <p className="text-xs text-muted">{d.total} cartões · {d.due} para revisar · {d.new_cards} novos</p></div>
        <Button size="sm" variant="outline" onClick={() => setExpanded(expanded === d.id ? null : d.id)}>{expanded === d.id ? 'Fechar' : 'Editar cartões'}</Button>
        <Button size="icon-sm" variant="ghost" onClick={() => confirm('Excluir baralho e cartões?') && rm.mutate(d.id)} aria-label="Excluir baralho"><Trash2 /></Button></div>
      {expanded === d.id && <div className="mt-4 border-t border-border pt-4"><DeckCards deck={d} /></div>}
    </Card>)}</div>}
  </div>;
}
