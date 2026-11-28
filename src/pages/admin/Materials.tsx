/**
 * Upload de materiais pela interface: o PDF é lido NO NAVEGADOR com pdf.js (carregado sob demanda),
 * o hash SHA-256 evita duplicidade, e somente o texto é enviado em lotes ao Worker (checkpoint por página, retomável).
 * OCR de PDFs escaneados fica a cargo do importador local (scripts/import-pdfs.ts), sem limites de CPU do Worker.
 */
import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, FileText, RefreshCw, Trash2, Cpu, AlertTriangle, CheckCircle2, Terminal } from 'lucide-react';
import { api, post, del } from '@/lib/api';
import { Card, PageHeader, Button, Select, Field, Input, Badge, Progress, PageLoader, EmptyState, toast } from '@/components/ui';
import { useSubjects } from '@/hooks/useSubjects';
import { fmtDateTime, sha256Hex } from '@/lib/utils';

interface Job { id: number; kind: string; status: string; material_id: number; label: string; progress: number; total: number; error: string | null; attempts: number; issues: number; updated_at: string }
interface Mat { id: number; title: string; pages: number; status: string; subject: string | null; chunks: number; embeddings: number }

const HINTS: Array<[RegExp, string]> = [[/consumidor|defici|[eé]tica|lgpd|vendas|negocia/i, 'vendas-negociacao'], [/excel|word|windows|pragas|redes|internet|seguran|inform/i, 'informatica'], [/atualidades/i, 'atualidades-mercado-financeiro'], [/banc[aá]rios/i, 'conhecimentos-bancarios'], [/ingl/i, 'lingua-inglesa'], [/portugu/i, 'lingua-portuguesa'], [/financeira/i, 'matematica-financeira'], [/matem/i, 'matematica']];
const guessSubject = (name: string) => HINTS.find(([r]) => r.test(name))?.[1] ?? '';
const titleFrom = (name: string) => name.replace(/\.pdf$/i, '').replace(/^Apostila (de |-\s*)?/i, '').replace(/\s*-\s*/g, ' – ').trim();

export default function Materials() {
  const qc = useQueryClient(); const subjects = useSubjects();
  const jobs = useQuery({ queryKey: ['jobs'], queryFn: () => api<Job[]>('/admin/jobs'), refetchInterval: 8000 });
  const mats = useQuery({ queryKey: ['library'], queryFn: () => api<Mat[]>('/library') });
  const fileRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<Array<{ file: File; subject: string; title: string; status: string; pct: number }>>([]);
  const [busy, setBusy] = useState(false);
  const setItem = (i: number, patch: Partial<(typeof queue)[number]>) => setQueue((q) => q.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  async function processAll() {
    setBusy(true);
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    for (let i = 0; i < queue.length; i++) {
      const it = queue[i]; if (it.status === 'concluído') continue;
      try {
        if (it.file.size > 200 * 1024 * 1024) throw new Error('Arquivo acima de 200 MB — use o importador local.');
        setItem(i, { status: 'calculando hash', pct: 1 });
        const buf = await it.file.arrayBuffer();
        const hash = await sha256Hex(buf);
        const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
        const reg = await post<{ id: number; duplicate: boolean; resumeFromPage: number; status?: string }>('/admin/materials', { title: it.title, fileName: it.file.name, fileHash: hash, fileSize: it.file.size, pages: doc.numPages, subjectSlug: it.subject || null });
        if (reg.duplicate && reg.status && ['chunked', 'ready', 'embedded'].includes(reg.status)) { setItem(i, { status: 'já importado (duplicado ignorado)', pct: 100 }); continue; }
        let batch: Array<{ n: number; text: string }> = [];
        for (let p = reg.resumeFromPage; p <= doc.numPages; p++) {
          const page = await doc.getPage(p);
          const tc = await page.getTextContent();
          let text = ''; let lastY: number | null = null;
          for (const item of tc.items as Array<{ str: string; transform: number[]; hasEOL?: boolean }>) { const y = item.transform?.[5]; if (lastY != null && y != null && Math.abs(y - lastY) > 2) text += '\n'; text += item.str; if (item.hasEOL) text += '\n'; lastY = y ?? lastY; }
          batch.push({ n: p, text: text.replace(/\n{3,}/g, '\n\n').trim() });
          if (batch.length === 20 || p === doc.numPages) { await post(`/admin/materials/${reg.id}/pages`, { pages: batch }); batch = []; setItem(i, { status: `extraindo ${p}/${doc.numPages}`, pct: Math.round((p / doc.numPages) * 90) }); }
        }
        await post(`/admin/materials/${reg.id}/complete`);
        setItem(i, { status: 'concluído', pct: 100 });
      } catch (e) { setItem(i, { status: `falhou: ${(e as Error).message}` }); }
    }
    setBusy(false); qc.invalidateQueries({ queryKey: ['jobs'] }); qc.invalidateQueries({ queryKey: ['library'] });
  }

  const embed = useMutation({
    mutationFn: async (materialId: number) => { let total = 0; for (let k = 0; k < 500; k++) { const r = await post<{ done: boolean; processed: number }>(`/admin/materials/${materialId}/embed-batch`); total += r.processed; qc.invalidateQueries({ queryKey: ['jobs'] }); if (r.done) break; } return total; },
    onSuccess: (n) => { toast(`Embeddings gerados: ${n} trechos`, { tone: 'success' }); qc.invalidateQueries({ queryKey: ['library'] }); },
    onError: (e) => toast('Processo interrompido — pode ser retomado', { tone: 'error', description: (e as Error).message }),
  });
  const rm = useMutation({ mutationFn: (id: number) => del(`/admin/materials/${id}`), onSuccess: () => { qc.invalidateQueries({ queryKey: ['library'] }); qc.invalidateQueries({ queryKey: ['jobs'] }); } });
  const retry = useMutation({ mutationFn: (id: number) => post(`/admin/jobs/${id}/retry`), onSuccess: () => qc.invalidateQueries({ queryKey: ['jobs'] }) });

  return <div>
    <PageHeader icon={Upload} title="Materiais e processamento" description="Pipeline: identificação → hash → deduplicação → extração → páginas → classificação → segmentação → embeddings → indexação (pgvector) → disponível ao Mentor IA." />
    <div className="mb-6 grid gap-6 lg:grid-cols-[1fr_380px]">
      <Card className="p-5">
        <p className="mb-1 font-bold">Upload pelo navegador</p><p className="mb-4 text-sm text-muted">O texto é extraído no seu dispositivo; o PDF não é enviado ao servidor nem publicado. Ideal para PDFs com texto selecionável.</p>
        <input ref={fileRef} type="file" accept="application/pdf" multiple className="hidden" onChange={(e) => { const files = [...(e.target.files ?? [])].filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')); setQueue((q) => [...q, ...files.map((file) => ({ file, subject: guessSubject(file.name), title: titleFrom(file.name), status: 'pendente', pct: 0 }))]); e.target.value = ''; }} />
        <button onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border p-8 text-sm text-muted hover:border-primary hover:text-primary"><Upload className="size-6" />Selecionar PDFs</button>
        {queue.length > 0 && <div className="mt-4 space-y-3">{queue.map((q, i) => <div key={i} className="rounded-xl border border-border p-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_220px]"><Field label={q.file.name}><Input value={q.title} disabled={busy} onChange={(e) => setItem(i, { title: e.target.value })} /></Field>
            <Field label="Disciplina"><Select value={q.subject} disabled={busy} onChange={(e) => setItem(i, { subject: e.target.value })}><option value="">—</option>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select></Field></div>
          <div className="mt-2 flex items-center gap-2 text-xs"><Progress value={q.pct} className="h-1.5" /><span className="w-56 shrink-0 truncate text-muted">{q.status}</span></div></div>)}
          <div className="flex gap-2"><Button variant="accent" onClick={processAll} loading={busy}><Cpu />Processar {queue.length} arquivo(s)</Button><Button variant="ghost" disabled={busy} onClick={() => setQueue([])}>Limpar</Button></div></div>}
      </Card>
      <Card className="p-5 text-sm"><p className="mb-2 flex items-center gap-2 font-bold"><Terminal className="size-4" />Importador local (recomendado para lotes e OCR)</p>
        <p className="text-muted">Processamento pesado fora do Worker, com checkpoints, retomada, deduplicação e OCR opcional:</p>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-navy p-3 text-xs text-bb-yellow-soft">{`npm run import:pdfs -- "C:\\Users\\...\\Apostilas"\nnpm run embed`}</pre>
        <p className="mt-3 text-xs text-muted">Detalhes em docs/IMPORTAR-PDFS.md.</p></Card>
    </div>
    <h2 className="mb-3 font-bold">Materiais</h2>
    {mats.isLoading ? <PageLoader /> : !mats.data?.length ? <EmptyState icon={FileText} title="Nenhum material importado" /> : <Card className="mb-8 divide-y divide-border">{mats.data.map((m) => <div key={m.id} className="flex flex-wrap items-center gap-3 p-4">
      <FileText className="size-5 text-muted" /><div className="min-w-0 flex-1"><p className="font-semibold">{m.title}</p><p className="text-xs text-muted">{m.subject ?? 'sem disciplina'} · {m.pages} p. · {m.chunks} trechos · {m.embeddings} embeddings</p></div>
      <Badge variant={m.status === 'ready' ? 'success' : m.status === 'failed' ? 'danger' : 'warning'}>{m.status}</Badge>
      {m.chunks > m.embeddings && <Button size="sm" variant="outline" onClick={() => embed.mutate(m.id)} loading={embed.isPending && embed.variables === m.id}><Cpu />Gerar embeddings</Button>}
      <Button size="icon-sm" variant="ghost" onClick={() => confirm(`Excluir "${m.title}" e seus trechos?`) && rm.mutate(m.id)} aria-label="Excluir"><Trash2 /></Button></div>)}</Card>}
    <h2 className="mb-3 font-bold">Tarefas de processamento</h2>
    {jobs.data?.length ? <Card className="divide-y divide-border">{jobs.data.map((j) => <div key={j.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
      {j.status === 'done' ? <CheckCircle2 className="size-4 text-emerald-600" /> : j.status === 'failed' ? <AlertTriangle className="size-4 text-danger" /> : <RefreshCw className="size-4 animate-spin text-primary" />}
      <div className="min-w-0 flex-1"><p className="font-medium">{j.label}</p><p className="text-xs text-muted">{j.kind} · {j.progress}/{j.total} · tentativas {j.attempts} · {fmtDateTime(j.updated_at)}{j.issues ? ` · ${j.issues} aviso(s)` : ''}</p>{j.error && <p className="text-xs text-danger">{j.error}</p>}</div>
      <Progress value={(j.progress / Math.max(1, j.total)) * 100} className="w-32" />
      {j.status === 'failed' && <Button size="sm" variant="outline" onClick={() => retry.mutate(j.id)}>Reprocessar</Button>}</div>)}</Card> : <p className="text-sm text-muted">Nenhuma tarefa.</p>}
  </div>;
}
