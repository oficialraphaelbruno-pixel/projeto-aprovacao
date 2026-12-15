import { useMemo, useState } from 'react';
import { useContest, useLanguage } from '@/hooks/useContest';
import { useQuery, useMutation } from '@tanstack/react-query';
import { BookA, Search, Repeat } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Input, Badge, PageLoader, Button, EmptyState, toast } from '@/components/ui';
import { SpeakButton } from '@/components/LessonView';

interface Term { id: number; term: string; acronym: string | null; definition: string; category: string; subject: string | null; example: string | null }
export default function Glossary() {
  const { active } = useContest(); const lang = active?.kind === 'idioma'; const L = useLanguage();
  const [q, setQ] = useState(''); const [cat, setCat] = useState('');
  const terms = useQuery({ queryKey: ['glossary'], queryFn: () => api<Term[]>('/glossary'), staleTime: 600_000 });
  const schedule = useMutation({ mutationFn: (id: number) => post('/review-items', { itemType: 'glossary', itemId: id }), onSuccess: () => toast('Adicionado à revisão espaçada', { tone: 'success' }) });
  const cats = useMemo(() => [...new Set(terms.data?.map((t) => t.category))].sort(), [terms.data]);
  const list = useMemo(() => { const n = q.toLowerCase(); return (terms.data ?? []).filter((t) => (!cat || t.category === cat) && (!n || t.term.toLowerCase().includes(n) || t.acronym?.toLowerCase().includes(n) || t.definition.toLowerCase().includes(n))); }, [terms.data, q, cat]);
  return <div>
    {lang ? <PageHeader icon={BookA} title="Vocabulário" description={`${terms.data?.length ?? 0} palavras e expressões essenciais, com tradução, exemplo e pronúncia. Toque no alto-falante para ouvir e no ícone de revisão para memorizar.`} />
      : <PageHeader icon={BookA} title="Glossário" description={`${terms.data?.length ?? 0} termos de ${active?.kind === 'prefeitura' ? 'administração pública, licitações, orçamento, gestão e legislação' : 'Sistema Financeiro Nacional, produtos, mercado, matemática financeira, segurança e vendas'}.`} />}
    <div className="relative mb-3"><Search className="absolute left-3 top-3 size-4 text-muted" /><Input className="pl-9" placeholder="Buscar termo, sigla ou definição" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <div className="mb-5 flex flex-wrap gap-1.5"><button onClick={() => setCat('')} className={`rounded-full px-3 py-1 text-xs font-semibold ${!cat ? 'bg-primary text-primary-fg' : 'bg-surface-2'}`}>Todas</button>{cats.map((c) => <button key={c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1 text-xs font-semibold ${cat === c ? 'bg-primary text-primary-fg' : 'bg-surface-2'}`}>{c}</button>)}</div>
    {terms.isLoading ? <PageLoader /> : !list.length ? <EmptyState title="Nenhum termo encontrado" /> : <div className="grid gap-3 md:grid-cols-2">{list.map((t) => <Card key={t.id} className="p-4">
      <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><p className="flex items-center gap-1 font-bold" lang={lang ? L.html : undefined}>{lang && <SpeakButton text={t.term.replace(/^to /, '')} className="-ml-1.5" />}{t.acronym && <span className="mr-1.5 rounded-md bg-navy px-1.5 py-0.5 text-xs text-white">{t.acronym}</span>}{t.term}</p><p className="mt-0.5 text-[11px] text-muted">{t.category}{t.subject ? ` · ${t.subject}` : ''}</p></div>
        <Button size="icon-sm" variant="ghost" onClick={() => schedule.mutate(t.id)} aria-label="Revisar este termo"><Repeat /></Button></div>
      <p className="mt-2 text-sm leading-relaxed">{t.definition}</p>{t.example && <p className="mt-1 flex items-center gap-1 text-xs text-muted" lang={lang ? L.html : undefined}>Ex.: {t.example}{lang && <SpeakButton text={t.example} className="p-1" />}</p>}
    </Card>)}</div>}
    {!lang && <p className="mt-6 text-xs text-muted"><Badge variant="muted">Nota</Badge> Valores que mudam por norma (ex.: limite do FGC) devem ser conferidos na regulamentação vigente.</p>}
  </div>;
}
