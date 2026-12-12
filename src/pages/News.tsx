import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Newspaper, ExternalLink, Plus } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Badge, EmptyState, PageLoader, Button, Dialog, DialogContent, DialogTrigger, Field, Input, Textarea } from '@/components/ui';
import { useMe } from '@/components/AppLayout';
import { fmtDate } from '@/lib/utils';
import { useContest } from '@/hooks/useContest';
import { ContestUpdatesSection } from '@/components/ContestUpdates';

const SL_TOPICS = ['Gestão pública municipal', 'Santa Luzia/MG', 'Licitações e contratos', 'Orçamento e LRF', 'Gestão de pessoas no setor público', 'Transformação digital no governo', 'Legislação'];
const BB_TOPICS = ['Os bancos na era digital', 'Open Finance', 'Pix e arranjos de pagamento', 'Drex e moedas digitais', 'Política monetária', 'Sustentabilidade (ESG)', 'Segurança cibernética', 'Regulação do SFN', 'Fintechs e bancos digitais'];

export default function News() {
  const qc = useQueryClient(); const me = useMe(); const { active } = useContest(); const TOPICS = active?.kind === 'prefeitura' ? SL_TOPICS : BB_TOPICS;
  const q = useQuery({ queryKey: ['news'], queryFn: () => api<Array<{ id: number; title: string; summary: string; url: string | null; source: string; topic: string; published_at: string | null }>>('/news') });
  const [f, setF] = useState({ title: '', summary: '', url: '', source: '', topic: '', publishedAt: '' }); const [open, setOpen] = useState(false);
  const add = useMutation({ mutationFn: () => post('/admin/news', { ...f, topic: f.topic || TOPICS[0], url: f.url || null, publishedAt: f.publishedAt || null }), onSuccess: () => { setOpen(false); qc.invalidateQueries({ queryKey: ['news'] }); } });
  return <div>
    <PageHeader icon={Newspaper} title={active?.kind === 'prefeitura' ? 'Atualidades da gestão pública' : 'Atualidades do mercado financeiro'} description="Temas cobrados no edital, com notas curtas e link para a fonte original." actions={me.data?.user.role === 'admin' && <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline"><Plus />Registrar notícia</Button></DialogTrigger>
      <DialogContent title="Registrar notícia" description="Cadastre a partir de fontes confiáveis (Banco Central, Febraban, imprensa). Informe sempre a fonte.">
        <div className="space-y-3"><Field label="Título"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field><Field label="Resumo (com suas palavras)"><Textarea rows={4} value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Fonte"><Input value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} /></Field><Field label="Data"><Input type="date" value={f.publishedAt} onChange={(e) => setF({ ...f, publishedAt: e.target.value })} /></Field></div>
          <Field label="Link"><Input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://" /></Field>
          <Field label="Tema"><select className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Button className="w-full" disabled={!f.title || !f.summary || !f.source} loading={add.isPending} onClick={() => add.mutate()}>Salvar</Button></div></DialogContent></Dialog>} />
    <ContestUpdatesSection />
    <div className="mb-6 flex flex-wrap gap-1.5">{TOPICS.map((t) => <Badge key={t} variant="muted">{t}</Badge>)}</div>
    {q.isLoading ? <PageLoader /> : !q.data?.length ? <EmptyState icon={Newspaper} title="Nenhuma notícia registrada" description="As notícias são cadastradas a partir de fontes verificáveis — nada é inventado. Use os temas acima e o Mentor IA para estudar os conceitos." /> :
    <div className="grid gap-3 md:grid-cols-2">{q.data.map((n) => <Card key={n.id} className="p-5"><div className="mb-1 flex items-center gap-2 text-xs"><Badge>{n.topic}</Badge><span className="text-muted">{n.source} · {fmtDate(n.published_at, { day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
      <p className="font-bold">{n.title}</p><p className="mt-1 text-sm text-muted">{n.summary}</p>{n.url && <a href={n.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">Fonte<ExternalLink className="size-3.5" /></a>}</Card>)}</div>}
  </div>;
}
