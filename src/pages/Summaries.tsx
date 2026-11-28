import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScrollText, Sparkles, Network, Trash2, ChevronDown } from 'lucide-react';
import { api, post, del } from '@/lib/api';
import { Card, PageHeader, Button, Input, Select, Tabs, TabsList, TabsTrigger, TabsContent, EmptyState, PageLoader, Badge, toast } from '@/components/ui';
import { Markdown } from '@/components/Markdown';
import { useSubjects } from '@/hooks/useSubjects';
import { fmtDate } from '@/lib/utils';

interface MindNode { label: string; children: MindNode[] }
const COLORS = ['#465eff', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6', '#6366f1'];

function MindMapView({ data }: { data: MindNode }) {
  return <div className="overflow-x-auto pb-2"><div className="flex min-w-max items-start gap-6 p-2">
    <div className="mt-2 rounded-2xl bg-gradient-to-br from-navy to-bb-blue-dark px-5 py-4 text-center font-bold text-white shadow-lg">{data.label}</div>
    <div className="space-y-3 border-l-2 border-border pl-6">{data.children.map((c, i) => <div key={i} className="relative">
      <span className="absolute -left-6 top-4 h-0.5 w-6" style={{ background: COLORS[i % COLORS.length] }} />
      <div className="flex items-start gap-4"><div className="rounded-xl border-2 px-4 py-2 text-sm font-semibold" style={{ borderColor: COLORS[i % COLORS.length] }}>{c.label}</div>
        {c.children?.length > 0 && <ul className="space-y-1 pt-1">{c.children.map((l, j) => <li key={j} className="flex items-center gap-2 text-sm"><span className="size-1.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />{l.label}</li>)}</ul>}</div>
    </div>)}</div>
  </div></div>;
}

export default function Summaries() {
  const qc = useQueryClient(); const subjects = useSubjects();
  const [topic, setTopic] = useState(''); const [subject, setSubject] = useState(''); const [open, setOpen] = useState<number | null>(null);
  const sums = useQuery({ queryKey: ['summaries'], queryFn: () => api<Array<{ id: number; title: string; body: string; subject: string | null; origin: string; created_at: string; references: Array<{ n: number; title: string; pages: string }> | null }>>('/summaries') });
  const maps = useQuery({ queryKey: ['mindmaps'], queryFn: () => api<Array<{ id: number; title: string; data: MindNode; subject: string | null; created_at: string }>>('/mindmaps') });
  const onErr = (e: unknown) => toast('Geração indisponível', { tone: 'error', description: (e as Error).message });
  const genSum = useMutation({ mutationFn: () => post('/ai/generate/summary', { topic, subjectSlug: subject || undefined }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['summaries'] }); toast('Resumo criado', { tone: 'success' }); }, onError: onErr });
  const genMap = useMutation({ mutationFn: () => post('/ai/generate/mindmap', { topic, subjectSlug: subject || undefined }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['mindmaps'] }); toast('Mapa mental criado', { tone: 'success' }); }, onError: onErr });
  const rmSum = useMutation({ mutationFn: (id: number) => del(`/summaries/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['summaries'] }) });
  const rmMap = useMutation({ mutationFn: (id: number) => del(`/mindmaps/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['mindmaps'] }) });
  return <div>
    <PageHeader icon={ScrollText} title="Resumos inteligentes e mapas mentais" description="Gerados a partir dos trechos das suas apostilas, com referências. Ficam salvos e são reaproveitados — sem nova cobrança para o mesmo tema." />
    <Card className="mb-6 p-4"><div className="grid gap-2 sm:grid-cols-[1fr_220px_auto_auto]">
      <Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Tema (ex.: Política monetária, LGPD, Excel – funções)" />
      <Select value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">Qualquer disciplina</option>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select>
      <Button variant="accent" disabled={topic.trim().length < 2} loading={genSum.isPending} onClick={() => genSum.mutate()}><Sparkles />Resumo</Button>
      <Button variant="outline" disabled={topic.trim().length < 2} loading={genMap.isPending} onClick={() => genMap.mutate()}><Network />Mapa mental</Button>
    </div></Card>
    <Tabs defaultValue="resumos"><TabsList className="mb-4"><TabsTrigger value="resumos">Resumos ({sums.data?.length ?? 0})</TabsTrigger><TabsTrigger value="mapas">Mapas mentais ({maps.data?.length ?? 0})</TabsTrigger></TabsList>
      <TabsContent value="resumos">{sums.isLoading ? <PageLoader /> : !sums.data?.length ? <EmptyState icon={ScrollText} title="Nenhum resumo" /> : <div className="space-y-3">{sums.data.map((s) => <Card key={s.id} className="p-5">
        <div className="flex items-center gap-2"><button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setOpen(open === s.id ? null : s.id)}><ChevronDown className={`size-4 transition ${open === s.id ? 'rotate-180' : ''}`} /><p className="font-bold">{s.title}</p></button>
          {s.subject && <Badge variant="muted">{s.subject}</Badge>}<Badge variant={s.origin === 'ai' ? 'gold' : 'muted'}>{s.origin === 'ai' ? 'IA' : 'manual'}</Badge><span className="text-xs text-muted">{fmtDate(s.created_at)}</span>
          <button onClick={() => rmSum.mutate(s.id)} className="text-muted hover:text-danger" aria-label="Excluir"><Trash2 className="size-4" /></button></div>
        {open === s.id && <div className="mt-4 border-t border-border pt-4"><Markdown text={s.body} className="text-sm" />{!!s.references?.length && <p className="mt-3 text-xs text-muted">Fontes: {s.references.map((r) => `[${r.n}] ${r.title} p.${r.pages}`).join(' · ')}</p>}</div>}
      </Card>)}</div>}</TabsContent>
      <TabsContent value="mapas">{maps.isLoading ? <PageLoader /> : !maps.data?.length ? <EmptyState icon={Network} title="Nenhum mapa mental" /> : <div className="space-y-4">{maps.data.map((m) => <Card key={m.id} className="p-5">
        <div className="mb-3 flex items-center gap-2"><p className="flex-1 font-bold">{m.title}</p>{m.subject && <Badge variant="muted">{m.subject}</Badge>}<button onClick={() => rmMap.mutate(m.id)} className="text-muted hover:text-danger" aria-label="Excluir"><Trash2 className="size-4" /></button></div>
        <MindMapView data={m.data} /></Card>)}</div>}</TabsContent>
    </Tabs>
  </div>;
}
