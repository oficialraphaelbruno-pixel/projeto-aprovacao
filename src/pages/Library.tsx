import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Library as LibIcon, Search, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, PageHeader, Input, Badge, Button, EmptyState, PageLoader, Select } from '@/components/ui';
import { useSubjects } from '@/hooks/useSubjects';

interface Mat { id: number; title: string; file_name: string; pages: number; status: string; subject: string | null; subject_slug: string | null; color: string | null; chunks: number; embeddings: number; relevance: number }
interface Passage { chunkId: number; materialId: number; title: string; subject: string | null; pageStart: number; pageEnd: number; content: string }

function Viewer({ id }: { id: number }) {
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ['pages', id, page], queryFn: () => api<{ material: { title: string; pages: number }; pages: Array<{ page_number: number; text: string }> }>(`/library/${id}/pages?pagina=${page}`) });
  if (q.isLoading) return <PageLoader />;
  const total = q.data?.material.pages ?? 1;
  return <Card className="p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><p className="font-bold">{q.data?.material.title}</p>
      <div className="flex items-center gap-2 text-sm"><Button size="icon-sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 5))} aria-label="Anterior"><ChevronLeft /></Button>
        <span>Páginas {page}–{Math.min(total, page + 4)} de {total}</span>
        <Button size="icon-sm" variant="outline" disabled={page + 5 > total} onClick={() => setPage((p) => p + 5)} aria-label="Próximas"><ChevronRight /></Button></div></div>
    {q.data?.pages.length ? q.data.pages.map((p) => <article key={p.page_number} className="mb-6 border-b border-border pb-6 last:border-0">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Página {p.page_number}</p><p className="whitespace-pre-wrap text-sm leading-relaxed">{p.text}</p></article>)
      : <p className="text-sm text-muted">Sem texto extraído nessas páginas (pode exigir OCR pelo importador local).</p>}
  </Card>;
}

export default function Library() {
  const [params, setParams] = useSearchParams();
  const [term, setTerm] = useState(''); const [subject, setSubject] = useState('');
  const [query, setQuery] = useState<string | null>(null);
  const subjects = useSubjects();
  const mats = useQuery({ queryKey: ['library'], queryFn: () => api<Mat[]>('/library') });
  const search = useQuery({ queryKey: ['lib-search', query, subject], enabled: !!query, queryFn: () => api<Passage[]>(`/library/search?q=${encodeURIComponent(query!)}&disciplina=${subject}`) });
  const open = params.get('material');
  return <div>
    <PageHeader icon={LibIcon} title="Biblioteca digital" description="Apostilas processadas, com busca no conteúdo e leitura por página. Os arquivos ficam privados; aqui você consulta o texto indexado." />
    <form className="mb-6 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (term.trim().length > 1) setQuery(term.trim()); }}>
      <div className="relative flex-1"><Search className="absolute left-3 top-3 size-4 text-muted" /><Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Buscar nas apostilas (ex.: Copom, juros compostos, LGPD)" className="pl-9" /></div>
      <Select className="sm:w-56" value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">Todas as disciplinas</option>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select>
      <Button type="submit">Buscar</Button>
    </form>
    {query && <section className="mb-8"><h2 className="mb-3 font-bold">Resultados para “{query}”</h2>
      {search.isLoading ? <PageLoader /> : search.data?.length ? <div className="space-y-3">{search.data.map((p) => <Card key={p.chunkId} className="p-4">
        <div className="mb-1 flex flex-wrap items-center gap-2 text-xs"><Badge>{p.title}</Badge><span className="text-muted">p. {p.pageStart}{p.pageEnd !== p.pageStart ? `–${p.pageEnd}` : ''}</span>
          <button className="ml-auto font-semibold text-primary" onClick={() => setParams({ material: String(p.materialId) })}>Abrir</button></div>
        <p className="line-clamp-4 text-sm text-muted">{p.content}</p></Card>)}</div> : <EmptyState title="Nada encontrado" description="Tente outros termos ou importe mais materiais." />}
    </section>}
    {open ? <div className="space-y-3"><Button variant="ghost" size="sm" onClick={() => setParams({})}><ChevronLeft />Voltar à lista</Button><Viewer id={Number(open)} /></div> :
    mats.isLoading ? <PageLoader /> : mats.data?.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{mats.data.map((m) => <button key={m.id} onClick={() => setParams({ material: String(m.id) })} className="text-left">
      <Card className="flex h-full gap-3 p-4 transition hover:border-primary"><div className="rounded-xl bg-surface-2 p-2.5" style={{ color: m.color ?? undefined }}><FileText className="size-5" /></div>
        <div className="min-w-0"><p className="font-semibold leading-tight">{m.title}</p><p className="mt-1 text-xs text-muted">{m.subject ?? 'Sem disciplina'} · {m.pages} páginas</p>
          <div className="mt-2 flex gap-1.5"><Badge variant={m.status === 'ready' ? 'success' : m.status === 'failed' ? 'danger' : 'warning'}>{m.status === 'ready' ? 'Indexado' : m.status}</Badge>{m.embeddings > 0 && <Badge variant="muted">busca semântica</Badge>}</div></div></Card></button>)}</div>
    : <EmptyState icon={LibIcon} title="Biblioteca vazia" description={<>As apostilas são importadas pelo administrador em <b>Materiais e processamento</b> (upload no navegador) ou pelo importador local <code>npm run import:pdfs</code>.</>} />}
  </div>;
}
