import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessagesSquare, Mic, Square, Volume2, Lock, Send, Flag, Lightbulb, ArrowRight, Keyboard, ExternalLink } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Card, PageHeader, Button, Badge, Input, PageLoader, toast } from '@/components/ui';
import { useLanguage } from '@/hooks/useContest';
import { useActivityFeedback, type ActivityResult } from '@/hooks/useActivityFeedback';
import { recordingSupported, speak, startRecording, ttsSupported } from '@/lib/speech';
import { brl, cn, fmtDate } from '@/lib/utils';

interface Scenario { id: string; title: string; description: string; opener: string; openerPt: string; openerRom?: string }
interface Catalog { unlocked: boolean; price: number; paymentUrl: string | null; note: string | null; scenarios: Scenario[] }
type Turn = { role: 'ai' | 'user'; text: string; pt?: string; rom?: string | null; correction?: string | null };
interface Feedback { summary: string; score: number; level: string; mistakes: Array<{ said: string; better: string; explanation: string }>; phrases: Array<{ text: string; pt: string }>; tip: string }

/** Conversa por voz com IA: você fala, a IA responde falando, e no fim vem o feedback com seus erros. */
export default function Conversation() {
  const L = useLanguage(); const qc = useQueryClient(); const feedback = useActivityFeedback();
  const cat = useQuery({ queryKey: ['voice-catalog'], queryFn: () => api<Catalog>('/voice/scenarios') });
  const past = useQuery({ queryKey: ['voice-sessions'], queryFn: () => api<Array<{ id: string; scenario: string; created_at: string; score: string | null }>>('/ai/voice/sessions'), enabled: !!cat.data?.unlocked });
  const [session, setSession] = useState<null | { id: string; scenario: Scenario }>(null);
  const [turns, setTurns] = useState<Turn[]>([]); const [showPt, setShowPt] = useState(false);
  const [rec, setRec] = useState<null | { stop: () => void }>(null); const [busy, setBusy] = useState<'' | 'ouvindo' | 'pensando'>('');
  const [typed, setTyped] = useState(''); const [typeMode, setTypeMode] = useState(!recordingSupported());
  const [result, setResult] = useState<Feedback | null>(null); const [turnInfo, setTurnInfo] = useState({ used: 0, max: 12 });
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [turns, busy]);

  const start = useMutation({ mutationFn: (sc: Scenario) => post<{ id: string; turns: Turn[] }>('/ai/voice/sessions', { scenario: sc.id }).then((r) => ({ ...r, sc })),
    onSuccess: (r) => { setSession({ id: r.id, scenario: r.sc }); setTurns(r.turns); setResult(null); setTurnInfo({ used: 0, max: 12 }); if (ttsSupported()) void speak(r.turns[0].text); },
    onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  const finish = useMutation({ mutationFn: () => post<{ feedback: Feedback | null; minutes: number; activity: ActivityResult | null }>(`/ai/voice/sessions/${session!.id}/finish`, {}),
    onSuccess: (r) => { setResult(r.feedback ?? { summary: 'Você não chegou a falar nesta conversa.', score: 0, level: '—', mistakes: [], phrases: [], tip: 'Tente de novo e responda pelo menos 3 vezes.' }); if (r.activity) feedback(r.activity, 30); void qc.invalidateQueries({ queryKey: ['voice-sessions'] }); },
    onError: (e) => toast((e as Error).message, { tone: 'error' }) });

  const sendText = async (text: string) => {
    if (!session || !text.trim()) return;
    setTurns((t) => [...t, { role: 'user', text }]); setBusy('pensando');
    try {
      const r = await post<{ reply: string; replyPt: string; romanization: string | null; correction: string | null; end: boolean; userTurns: number; maxTurns: number }>(`/ai/voice/sessions/${session.id}/turn`, { text });
      setTurns((t) => { const copy = [...t]; copy[copy.length - 1] = { ...copy[copy.length - 1], correction: r.correction }; return [...copy, { role: 'ai', text: r.reply, pt: r.replyPt, rom: r.romanization }]; });
      setTurnInfo({ used: r.userTurns, max: r.maxTurns });
      if (ttsSupported()) void speak(r.reply);
      if (r.end) toast('A cena chegou ao fim. Encerre para ver seu feedback!');
    } catch (e) { toast((e as Error).message, { tone: 'error' }); setTurns((t) => t.slice(0, -1)); }
    finally { setBusy(''); }
  };
  const talk = async () => {
    if (rec) { rec.stop(); return; }
    try {
      window.speechSynthesis?.cancel();
      const h = await startRecording(20000); setRec(h);
      const { blob, seconds } = await h.done; setRec(null);
      if (seconds < 0.5 || blob.size < 800) { toast('Não captei sua voz. Toque, fale e toque de novo para enviar.', { tone: 'error' }); return; }
      setBusy('ouvindo');
      const fd = new FormData(); fd.append('audio', blob); fd.append('seconds', String(Math.min(30, seconds)));
      const t = await api<{ text: string }>('/ai/speech/transcribe', { method: 'POST', body: fd });
      setBusy('');
      if (!t.text.trim()) { toast('Não entendi. Tente falar um pouco mais alto.', { tone: 'error' }); return; }
      await sendText(t.text);
    } catch (e) { setRec(null); setBusy(''); const m = (e as Error).message; toast(/Permission|NotAllowed|denied/i.test(m) ? 'Permita o uso do microfone no navegador.' : m, { tone: 'error' }); }
  };

  if (cat.isLoading) return <PageLoader />;
  const c = cat.data!;
  const header = <PageHeader icon={MessagesSquare} title={`Conversa por voz · ${L.name}`} description="Escolha uma cena, fale com a IA e receba a correção no final. A IA responde em voz alta, com tradução se você quiser." />;

  if (!c.unlocked) return <div className="mx-auto max-w-2xl">{header}
    <Card className="p-6 text-center">
      <Lock className="mx-auto size-10 text-primary" />
      <p className="mt-3 text-xl font-extrabold">Recurso extra: {brl(c.price)}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">A conversa por voz com IA é o treino mais próximo de conversar de verdade: cenas do dia a dia, a IA respondendo em voz alta e um relatório com seus erros e frases úteis ao final.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {c.paymentUrl ? <Button asChild variant="accent"><a href={c.paymentUrl} target="_blank" rel="noopener noreferrer"><ExternalLink />Liberar por {brl(c.price)}</a></Button>
          : <Badge variant="muted">Peça a liberação ao administrador da plataforma</Badge>}
      </div>
      <p className="mt-4 text-xs text-muted">{c.note ?? 'Após o pagamento, o acesso é liberado na sua conta.'}</p>
      {c.scenarios.length > 0 && <div className="mt-6 text-left"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Cenas incluídas</p>
        <div className="grid gap-2 sm:grid-cols-2">{c.scenarios.map((s) => <div key={s.id} className="rounded-xl border border-border p-3 text-sm"><p className="font-semibold">{s.title}</p><p className="text-xs text-muted">{s.description}</p></div>)}</div></div>}
    </Card>
  </div>;

  if (!session) return <div>{header}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{c.scenarios.map((s) => <Card key={s.id} className="flex flex-col p-5">
      <p className="font-bold">{s.title}</p><p className="mt-1 flex-1 text-sm text-muted">{s.description}</p>
      <p className="mt-3 text-sm italic" lang={L.html}>“{s.opener}”</p>
      <Button className="mt-4" variant="accent" loading={start.isPending && start.variables?.id === s.id} onClick={() => start.mutate(s)}><Mic />Começar</Button>
    </Card>)}</div>
    {!!past.data?.length && <><p className="mb-2 mt-8 text-sm font-bold uppercase tracking-wider text-muted">Conversas anteriores</p>
      <div className="flex flex-wrap gap-2">{past.data.map((p) => <Badge key={p.id} variant="muted">{c.scenarios.find((s) => s.id === p.scenario)?.title ?? p.scenario} · {fmtDate(p.created_at, { day: '2-digit', month: 'short' })}{p.score ? ` · nota ${p.score}` : ''}</Badge>)}</div></>}
  </div>;

  if (result) return <div className="mx-auto max-w-3xl">{header}
    <Card className="p-6">
      <div className="flex flex-wrap items-center gap-2"><Badge>{`Nota ${Number(result.score).toLocaleString('pt-BR')}/10`}</Badge><Badge variant="muted">Nível estimado {result.level}</Badge><Badge variant="muted">{session.scenario.title}</Badge></div>
      <p className="mt-3">{result.summary}</p>
      {result.mistakes.length > 0 && <><p className="mb-2 mt-5 text-xs font-bold uppercase tracking-wider text-muted">Para melhorar</p>
        <div className="divide-y divide-border rounded-xl border border-border">{result.mistakes.map((m, k) => <div key={k} className="p-3 text-sm">
          <p><span className="rounded bg-red-500/15 px-1" lang={L.html}>{m.said}</span> <ArrowRight className="mx-1 inline size-3.5 text-muted" /> <span className="rounded bg-emerald-500/15 px-1 font-semibold" lang={L.html}>{m.better}</span></p>
          <p className="mt-1 text-muted">{m.explanation}</p></div>)}</div></>}
      {result.phrases.length > 0 && <><p className="mb-2 mt-5 text-xs font-bold uppercase tracking-wider text-muted">Frases úteis desta cena</p>
        <div className="space-y-1">{result.phrases.map((p, k) => <p key={k} className="flex items-center gap-2 text-sm">{ttsSupported() && <button onClick={() => void speak(p.text)} className="rounded-full p-1 text-primary hover:bg-primary/10" aria-label="Ouvir"><Volume2 className="size-4" /></button>}<span className="font-semibold" lang={L.html}>{p.text}</span><span className="text-muted">— {p.pt}</span></p>)}</div></>}
      {result.tip && <p className="mt-5 flex gap-2 rounded-xl bg-amber-500/10 p-3 text-sm"><Lightbulb className="size-4 shrink-0 text-amber-600" />{result.tip}</p>}
      <div className="mt-6 flex gap-2"><Button variant="accent" onClick={() => start.mutate(session.scenario)}>Repetir a cena</Button><Button variant="outline" onClick={() => { setSession(null); setResult(null); }}>Outras cenas</Button></div>
    </Card>
  </div>;

  return <div className="mx-auto max-w-3xl">
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <p className="text-lg font-extrabold">{session.scenario.title}</p><Badge variant="muted">{turnInfo.used}/{turnInfo.max} falas</Badge>
      <label className="ml-auto flex items-center gap-1.5 text-xs"><input type="checkbox" checked={showPt} onChange={(e) => setShowPt(e.target.checked)} />Mostrar tradução</label>
    </div>
    <Card className="max-h-[55vh] min-h-[40vh] space-y-3 overflow-y-auto p-4">
      {turns.map((t, k) => <div key={k} className={cn('flex flex-col', t.role === 'user' ? 'items-end' : 'items-start')}>
        <div className={cn('max-w-[85%] rounded-2xl px-4 py-2.5', t.role === 'user' ? 'bg-primary text-primary-fg' : 'bg-surface-2')}>
          <p className="flex items-start gap-1.5" lang={L.html}>{t.role === 'ai' && ttsSupported() && <button onClick={() => void speak(t.text)} className="-ml-1 mt-0.5 shrink-0 rounded-full p-0.5 text-primary hover:bg-primary/10" aria-label="Ouvir de novo"><Volume2 className="size-4" /></button>}{t.text}</p>
          {t.rom && <p className="text-xs italic opacity-80">{t.rom}</p>}
          {showPt && t.pt && <p className="mt-1 text-xs opacity-75">{t.pt}</p>}
        </div>
        {t.correction && <p className="mt-1 max-w-[85%] rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs"><Lightbulb className="mr-1 inline size-3 text-amber-600" />{t.correction}</p>}
      </div>)}
      {busy && <p className="text-xs text-muted">{busy === 'ouvindo' ? 'Entendendo o que você disse…' : 'A IA está respondendo…'}</p>}
      <div ref={end} />
    </Card>
    <div className="mt-4 flex flex-col items-center gap-2">
      {!typeMode ? <>
        <button disabled={!!busy || finish.isPending || turnInfo.used >= turnInfo.max} onClick={() => void talk()} aria-label={rec ? 'Enviar fala' : 'Falar'}
          className={cn('flex size-20 items-center justify-center rounded-full text-white shadow-lg transition active:scale-95 disabled:opacity-50', rec ? 'animate-pulse bg-red-600' : 'bg-primary hover:brightness-110')}>{rec ? <Square className="size-7" /> : <Mic className="size-8" />}</button>
        <p className="text-sm text-muted">{rec ? 'Gravando… toque para enviar' : 'Toque e fale; toque de novo para enviar'}</p>
        <button className="text-xs text-muted underline" onClick={() => setTypeMode(true)}><Keyboard className="mr-1 inline size-3" />Prefiro digitar</button>
      </> : <form className="flex w-full gap-2" onSubmit={(e) => { e.preventDefault(); const t = typed; setTyped(''); void sendText(t); }}>
        <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={`Escreva em ${L.name}…`} lang={L.html} disabled={!!busy} autoFocus />
        <Button type="submit" disabled={!typed.trim() || !!busy}><Send /></Button>
        {recordingSupported() && <Button type="button" variant="ghost" onClick={() => setTypeMode(false)}><Mic /></Button>}
      </form>}
      <Button variant="outline" className="mt-2" loading={finish.isPending} disabled={!!busy} onClick={() => finish.mutate()}><Flag />Encerrar e ver o feedback</Button>
    </div>
  </div>;
}
