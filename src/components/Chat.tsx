/** Chat do Mentor IA com streaming, ferramentas executadas e referências. Compartilhado pela página e pelo widget flutuante. */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Send, Wrench, BookMarked, Square, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { streamSSE, api } from '@/lib/api';
import { Markdown } from './Markdown';
import { Button, Textarea } from './ui';
import { cn } from '@/lib/utils';
import { useContest } from '@/hooks/useContest';

export interface ChatMsg { role: 'user' | 'assistant'; content: string; tools?: Array<{ name: string; status: string; result?: unknown }>; references?: Array<{ n: number; title: string; pages: string }>; error?: string }

const TOOL_LABELS: Record<string, string> = {
  searchStudyMaterials: 'Pesquisando nas apostilas', getStudentPerformance: 'Consultando seu desempenho', getWeakTopics: 'Identificando pontos fracos', getPendingReviews: 'Verificando revisões',
  generateFlashcards: 'Criando flashcards', generateQuestions: 'Gerando questões inéditas', createSimulation: 'Montando simulado', createStudySession: 'Montando sessão de estudo',
  createStudyPlan: 'Criando plano de estudos', explainQuestion: 'Explicando questão', addToErrorNotebook: 'Atualizando caderno de erros', scheduleReview: 'Agendando revisão',
  generateMindMap: 'Gerando mapa mental', generateSummary: 'Gerando resumo', searchFinancialGlossary: 'Consultando glossário', getOfficialExamQuestions: 'Buscando questões oficiais',
  getFormula: 'Consultando fórmulas', getStudyStatistics: 'Calculando estatísticas', getExamSyllabus: 'Consultando edital', analyzeEssay: 'Corrigindo redação',
};
const TOOL_LINKS: Record<string, (r: Record<string, unknown>) => string | null> = {
  generateFlashcards: () => '/flashcards', createSimulation: (r) => (r.id ? `/simulados/${r.id}` : null), createStudySession: () => '/planejamento', createStudyPlan: () => '/planejamento',
  generateMindMap: () => '/resumos', generateSummary: () => '/resumos', generateQuestions: () => '/questoes?origem=ai&status=nao-resolvidas',
};

export const EN_SUGGESTIONS = ['Me explique a diferença entre do e does com exemplos', 'Crie 15 flashcards com os verbos irregulares mais usados', 'Corrija: “She don\'t like to study in the night.”', 'Crie um diálogo curto num restaurante, estilo cena de filme', 'Quais falsos cognatos mais confundem brasileiros?', 'Compare o present perfect com o espanhol'];
const SL_SUGGESTIONS = ['Crie 20 flashcards sobre a Lei 14.133/2021 (licitações).', 'Tenho 30 minutos para estudar hoje.', 'Explique os princípios da Administração Pública (LIMPE).', 'Monte um plano de estudos para a prova de 14/03/2027.', 'Qual é o meu desempenho até agora?'];
export const SUGGESTIONS = ['Crie 20 flashcards sobre Sistema Financeiro Nacional.', 'Tenho 30 minutos para estudar hoje.', 'Crie um simulado com as questões que mais erro.', 'Explique a diferença entre SAC e Tabela Price.', 'Qual é o meu desempenho até agora?'];

export function useChat(initialConversation?: string | null) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(initialConversation ?? null);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const qc = useQueryClient();

  useEffect(() => {
    if (!initialConversation) return;
    api<{ messages: Array<{ role: 'user' | 'assistant'; content: string; references: ChatMsg['references']; tool_calls: ChatMsg['tools'] }> }>(`/ai/conversations/${initialConversation}`)
      .then((c) => { setMessages(c.messages.map((m) => ({ role: m.role, content: m.content, references: m.references ?? undefined, tools: m.tool_calls ?? undefined }))); setConversationId(initialConversation); }).catch(() => undefined);
  }, [initialConversation]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    setBusy(true);
    setMessages((m) => [...m, { role: 'user', content: text }, { role: 'assistant', content: '', tools: [] }]);
    const patch = (fn: (m: ChatMsg) => ChatMsg) => setMessages((all) => { const copy = [...all]; copy[copy.length - 1] = fn(copy[copy.length - 1]); return copy; });
    abort.current = new AbortController();
    try {
      await streamSSE('/ai/chat', { conversationId, message: text }, (event, data) => {
        const d = data as Record<string, unknown>;
        if (event === 'meta') setConversationId(d.conversationId as string);
        else if (event === 'delta') patch((m) => ({ ...m, content: m.content + (d.t as string) }));
        else if (event === 'references') patch((m) => ({ ...m, references: d as unknown as ChatMsg['references'] }));
        else if (event === 'tool') patch((m) => {
          const tools = [...(m.tools ?? [])]; const idx = tools.findIndex((t) => t.name === d.name && t.status === 'running');
          const entry = { name: d.name as string, status: d.status as string, result: d.result };
          if (idx >= 0 && d.status !== 'running') tools[idx] = entry; else if (d.status === 'running') tools.push(entry);
          return { ...m, tools };
        });
        else if (event === 'error') patch((m) => ({ ...m, error: d.message as string }));
      }, abort.current.signal);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') patch((m) => ({ ...m, error: (e as Error).message }));
    } finally {
      setBusy(false);
      ['decks', 'simulations', 'plan', 'summaries', 'mindmaps', 'dashboard', 'review-queue', 'conversations', 'questions'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    }
  }
  return { messages, send, busy, stop: () => abort.current?.abort(), conversationId, reset: () => { setMessages([]); setConversationId(null); } };
}

export function ChatThread({ chat, compact }: { chat: ReturnType<typeof useChat>; compact?: boolean }) {
  const { active } = useContest(); const sugg = active?.kind === 'prefeitura' ? SL_SUGGESTIONS : active?.kind === 'idioma' ? ((active.info?.chatSuggestions as string[] | undefined) ?? EN_SUGGESTIONS) : SUGGESTIONS;
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [chat.messages]);
  const submit = () => { const t = text; setText(''); void chat.send(t); };
  return <div className="flex h-full min-h-0 flex-col">
    <div className={cn('flex-1 space-y-4 overflow-y-auto scrollbar-thin', compact ? 'p-3' : 'p-1 sm:p-2')}>
      {!chat.messages.length && <div className="space-y-3 py-4 text-center">
        <div className="mx-auto w-fit rounded-2xl bg-bb-yellow p-3 text-navy"><Sparkles className="size-6" /></div>
        <p className="font-bold">Olá! Sou seu Mentor IA.</p>
        <p className="mx-auto max-w-sm text-sm text-muted">Tiro dúvidas com base nas suas apostilas e executo ações reais: crio flashcards, simulados, planos e sessões de estudo.</p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">{sugg.slice(0, compact ? 3 : 5).map((s) => <button key={s} onClick={() => chat.send(s)} className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:border-primary hover:text-primary">{s}</button>)}</div>
      </div>}
      {chat.messages.map((m, i) => <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
        <div className={cn('max-w-[92%] rounded-2xl px-4 py-2.5 text-sm', m.role === 'user' ? 'bg-primary text-primary-fg' : 'border border-border bg-surface')}>
          {m.tools?.map((t, j) => { const link = t.status === 'ok' && TOOL_LINKS[t.name]?.((t.result ?? {}) as Record<string, unknown>);
            return <div key={j} className="mb-2 flex items-center gap-2 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs">
              {t.status === 'running' ? <Wrench className="size-3.5 animate-pulse text-primary" /> : t.status === 'ok' ? <CheckCircle2 className="size-3.5 text-emerald-600" /> : <AlertCircle className="size-3.5 text-danger" />}
              <span className="font-medium">{TOOL_LABELS[t.name] ?? t.name}{t.status === 'running' ? '…' : ''}</span>
              {link && <Link to={link} className="ml-auto font-semibold text-primary hover:underline">Abrir →</Link>}
            </div>; })}
          {m.role === 'assistant' ? (m.content ? <Markdown text={m.content} /> : !m.error && <span className="inline-flex gap-1 py-1"><span className="size-1.5 animate-bounce rounded-full bg-muted" /><span className="size-1.5 animate-bounce rounded-full bg-muted [animation-delay:120ms]" /><span className="size-1.5 animate-bounce rounded-full bg-muted [animation-delay:240ms]" /></span>) : <p className="whitespace-pre-wrap">{m.content}</p>}
          {m.error && <p className="mt-1 text-xs text-danger">{m.error}</p>}
          {!!m.references?.length && <div className="mt-2 border-t border-border pt-2"><p className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-muted"><BookMarked className="size-3" />Fontes</p>
            <ul className="space-y-0.5 text-xs text-muted">{dedupeRefs(m.references).map((r) => <li key={`${r.n}-${r.title}`}>[{r.n}] {r.title} — p. {r.pages}</li>)}</ul></div>}
        </div>
      </div>)}
      <div ref={end} />
    </div>
    <div className={cn('border-t border-border', compact ? 'p-2' : 'pt-3')}>
      <div className="flex items-end gap-2">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={compact ? 1 : 2} maxLength={4000} placeholder="Pergunte ou peça uma ação ao Mentor…" className="min-h-10 resize-none"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }} aria-label="Mensagem para o Mentor IA" />
        {chat.busy ? <Button size="icon" variant="outline" onClick={chat.stop} aria-label="Parar"><Square /></Button> : <Button size="icon" variant="accent" onClick={submit} disabled={!text.trim()} aria-label="Enviar"><Send /></Button>}
      </div>
    </div>
  </div>;
}

function dedupeRefs(refs: NonNullable<ChatMsg['references']>) { const seen = new Set<string>(); return refs.filter((r) => { const k = `${r.title}|${r.pages}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8); }
