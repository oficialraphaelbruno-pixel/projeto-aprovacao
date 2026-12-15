/**
 * Jogos da área de idiomas. Toda a correção é algorítmica (comparação palavra por palavra);
 * a única chamada paga é a transcrição da fala em “Fale a Frase” (centavos por minuto, dentro do orçamento de IA).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Square, Volume2, RotateCcw, Snail, Keyboard, Check } from 'lucide-react';
import { Badge, Button, Card, Input, toast } from '@/components/ui';
import { compareWords, normalizeWords, recordingSupported, speak, startRecording, ttsSupported } from '@/lib/speech';
import { api } from '@/lib/api';
import { useLanguage } from '@/hooks/useContest';
import { cn, shuffle } from '@/lib/utils';
export { makeNumberItems } from '@/lib/english';

export interface PhraseItem { id: number; prompt: string; answer: string; difficulty: number; explanation?: string | null }
type Result = { gameQuestionId?: number | null; refType?: 'game'; correct: boolean; timeMs?: number };
type Finish = (r: Result[], score: number, streak: number) => void;

/** Feedback de cada item (mesmo padrão dos outros jogos: tempo + Prosseguir). */
function ItemFeedback({ ok, children, onNext, last }: { ok: boolean; children: React.ReactNode; onNext: () => void; last: boolean }) {
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); onNext(); } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onNext]);
  return <div role="status" aria-live="polite" className={cn('mt-4 rounded-xl border p-4 animate-pop', ok ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-red-500/40 bg-red-500/10')}>
    {children}
    <div className="mt-3 flex justify-end"><Button size="sm" onClick={onNext} autoFocus>{last ? 'Ver resultado' : 'Prosseguir'}</Button></div>
  </div>;
}

function Header({ i, total, score, streak }: { i: number; total: number; score: number; streak: number }) {
  return <div className="mb-4 flex items-center gap-3 text-sm"><Badge variant="muted">{i + 1}/{total}</Badge><span className="font-bold text-amber-600">{score} pts</span><span className="font-bold text-orange-500">🔥 {streak}</span></div>;
}

function Words({ words }: { words: Array<{ word: string; ok: boolean }> }) {
  const L = useLanguage();
  return <p className="flex flex-wrap gap-1.5 text-lg font-semibold" lang={L.html}>{words.map((w, k) => <span key={k} className={cn('rounded-md px-1.5', w.ok ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200' : 'bg-red-500/15 text-red-800 underline decoration-wavy dark:text-red-200')}>{w.word}</span>)}</p>;
}

/** Estado comum: índice, pontuação, sequência e resultados. */
function useRun(items: PhraseItem[], onFinish: Finish) {
  const [i, setI] = useState(0); const [, force] = useState(0);
  // refs: o placar final é lido no mesmo clique que registra o último item (sem esperar o re-render)
  const st = useRef({ score: 0, streak: 0, best: 0 }); const results = useRef<Result[]>([]); const t0 = useRef(Date.now()); const done = useRef(false);
  const record = (ok: boolean, pts: number) => {
    results.current.push({ gameQuestionId: items[i].id, refType: 'game', correct: ok, timeMs: Date.now() - t0.current });
    const ns = ok ? st.current.streak + 1 : 0;
    st.current = { score: st.current.score + pts, streak: ns, best: Math.max(st.current.best, ns) }; force((x) => x + 1);
  };
  const next = () => { t0.current = Date.now(); if (i + 1 >= items.length) { if (!done.current) { done.current = true; onFinish(results.current, st.current.score, st.current.best); } } else setI(i + 1); };
  return { i, cur: items[i], score: st.current.score, streak: st.current.streak, record, next, last: i + 1 >= items.length };
}

/* ───────── Fale a Frase ───────── */
export function SpeakGame({ items, onFinish }: { items: PhraseItem[]; onFinish: Finish }) {
  const run = useRun(items, onFinish); const L = useLanguage();
  const [rec, setRec] = useState<null | { stop: () => void }>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState<null | { said: string; words: Array<{ word: string; ok: boolean }>; score: number }>(null);
  const [tries, setTries] = useState(0);
  const [typed, setTyped] = useState(''); const [typeMode, setTypeMode] = useState(!recordingSupported());
  useEffect(() => { setAttempt(null); setTries(0); setTyped(''); }, [run.i]);
  const evaluate = (said: string) => {
    const r = compareWords(run.cur.answer, said);
    setAttempt({ said, ...r }); setTries((t) => t + 1);
  };
  const start = async () => {
    try {
      const h = await startRecording(12000); setRec(h);
      const { blob, seconds } = await h.done; setRec(null);
      if (seconds < 0.5 || blob.size < 800) { toast('Não captei sua voz. Segure o botão e fale a frase inteira.', { tone: 'error' }); return; }
      setBusy(true);
      const fd = new FormData(); fd.append('audio', blob); fd.append('seconds', String(Math.min(30, seconds)));
      const body = await api<{ text: string }>('/ai/speech/transcribe', { method: 'POST', body: fd });
      evaluate(body.text ?? '');
    } catch (e) {
      setRec(null);
      const msg = (e as Error).message;
      toast(/Permission|NotAllowed|denied/i.test(msg) ? 'Permita o uso do microfone no navegador para treinar a fala.' : msg, { tone: 'error' });
    } finally { setBusy(false); }
  };
  const passed = attempt && attempt.score >= 0.8;
  const finishItem = () => { const ok = Boolean(passed); run.record(ok, ok ? Math.round(attempt!.score * 100) + (tries === 1 ? 50 : 0) : 0); run.next(); };
  return <div className="mx-auto max-w-2xl">
    <Header i={run.i} total={items.length} score={run.score} streak={run.streak} />
    <Card className="p-6">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">Fale em {L.name}</p>
      <p className="mt-2 text-2xl font-extrabold leading-snug" lang={L.html}>{run.cur.answer}</p>
      {run.cur.explanation && <p className="mt-1 text-sm italic text-primary/80">{run.cur.explanation}</p>}
      <p className="mt-1 text-sm text-muted">{run.cur.prompt}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {ttsSupported() && <><Button variant="outline" size="sm" onClick={() => void speak(run.cur.answer)}><Volume2 />Ouvir</Button><Button variant="ghost" size="sm" onClick={() => void speak(run.cur.answer, { rate: 0.65 })}><Snail />Devagar</Button></>}
      </div>
      {!typeMode ? <div className="mt-6 flex flex-col items-center gap-2">
        <button disabled={busy} onClick={() => (rec ? rec.stop() : void start())} aria-label={rec ? 'Parar gravação' : 'Gravar'}
          className={cn('flex size-20 items-center justify-center rounded-full text-white shadow-lg transition active:scale-95 disabled:opacity-60', rec ? 'animate-pulse bg-red-600' : 'bg-primary hover:brightness-110')}>
          {rec ? <Square className="size-7" /> : <Mic className="size-8" />}</button>
        <p className="text-sm text-muted">{busy ? 'Ouvindo o que você disse…' : rec ? 'Gravando… toque para parar' : 'Toque e fale a frase'}</p>
        <button className="text-xs text-muted underline" onClick={() => setTypeMode(true)}><Keyboard className="mr-1 inline size-3" />Sem microfone? Digite</button>
      </div> : <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) evaluate(typed); }}>
        <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={`Digite a frase em ${L.name}`} lang={L.html} autoFocus />
        <Button type="submit"><Check />Conferir</Button>
      </form>}
      {attempt && <ItemFeedback ok={Boolean(passed)} onNext={finishItem} last={run.last}>
        <p className="mb-2 font-bold">{passed ? `Muito bem! ${Math.round(attempt.score * 100)}% das palavras certas.` : `${Math.round(attempt.score * 100)}% — quase lá. Tente de novo ou siga em frente.`}</p>
        <Words words={attempt.words} />
        <p className="mt-2 text-xs text-muted">Entendi: “{attempt.said || '—'}”</p>
        {!passed && <Button size="sm" variant="outline" className="mt-3" onClick={() => setAttempt(null)}><RotateCcw />Tentar de novo</Button>}
      </ItemFeedback>}
    </Card>
  </div>;
}

/* ───────── Monte a Frase ───────── */
export function OrderGame({ items, onFinish }: { items: PhraseItem[]; onFinish: Finish }) {
  const run = useRun(items, onFinish); const L = useLanguage();
  const tokens = useMemo(() => run.cur.answer.replace(/[.?!,]/g, '').split(/\s+/).filter(Boolean), [run.cur]);
  const pool = useMemo(() => { let s = shuffle(tokens.map((w, k) => ({ w, k }))); for (let n = 0; n < 5 && tokens.length > 1 && s.every((x, k) => x.k === k); n++) s = shuffle(s); return s; }, [tokens]);
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState<null | boolean>(null);
  useEffect(() => { setPicked([]); setChecked(null); }, [run.i]);
  const built = picked.map((k) => pool.find((p) => p.k === k)!.w).join(' ');
  const check = () => { const ok = normalizeWords(built).join(' ') === normalizeWords(tokens.join(' ')).join(' '); setChecked(ok); if (ttsSupported()) void speak(run.cur.answer); };
  return <div className="mx-auto max-w-2xl">
    <Header i={run.i} total={items.length} score={run.score} streak={run.streak} />
    <Card className="p-6">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">Monte em {L.name}</p>
      <p className="mt-2 text-xl font-bold">{run.cur.prompt}</p>
      <div className="mt-5 min-h-14 rounded-xl border-2 border-dashed border-border p-2">
        <div className="flex flex-wrap gap-2">{picked.map((k) => <button key={k} disabled={checked !== null} onClick={() => setPicked(picked.filter((x) => x !== k))} className="rounded-lg bg-primary px-3 py-1.5 font-semibold text-primary-fg" lang={L.html}>{pool.find((p) => p.k === k)!.w}</button>)}</div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">{pool.map((p) => <button key={p.k} disabled={picked.includes(p.k) || checked !== null} onClick={() => setPicked([...picked, p.k])}
        className={cn('rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold transition hover:border-primary', picked.includes(p.k) && 'opacity-30')} lang={L.html}>{p.w}</button>)}</div>
      {checked === null && <div className="mt-5 flex gap-2"><Button disabled={picked.length !== tokens.length} onClick={check}><Check />Conferir</Button><Button variant="ghost" onClick={() => setPicked([])}>Limpar</Button></div>}
      {checked !== null && <ItemFeedback ok={checked} last={run.last} onNext={() => { run.record(checked, checked ? 100 : 0); run.next(); }}>
        <p className="font-bold">{checked ? 'Frase correta!' : 'Ordem incorreta'}</p>
        <p className="mt-1 text-lg font-semibold" lang={L.html}>{run.cur.answer}</p>{run.cur.explanation && <p className="text-sm italic text-primary/80">{run.cur.explanation}</p>}
        {!checked && <p className="mt-1 text-sm text-muted">Você montou: {built}</p>}
      </ItemFeedback>}
    </Card>
  </div>;
}

/* ───────── Ouça e Escreva (ditado) ───────── */
export function DictationGame({ items, onFinish }: { items: PhraseItem[]; onFinish: Finish }) {
  const run = useRun(items, onFinish); const L = useLanguage();
  const [text, setText] = useState(''); const [res, setRes] = useState<null | ReturnType<typeof compareWords>>(null); const [hint, setHint] = useState(false);
  useEffect(() => { setText(''); setRes(null); setHint(false); if (ttsSupported()) setTimeout(() => void speak(items[run.i].answer), 300); }, [run.i]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ttsSupported()) return <Card className="p-6 text-center text-sm text-muted">Seu navegador não tem voz em {L.name} disponível. Use o Chrome, Edge ou Safari (no Windows/Android, instale a voz do idioma nas configurações do sistema).</Card>;
  const ok = res ? res.score >= 0.9 : false;
  return <div className="mx-auto max-w-2xl">
    <Header i={run.i} total={items.length} score={run.score} streak={run.streak} />
    <Card className="p-6">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">Ouça e escreva o que ouviu</p>
      <div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" onClick={() => void speak(run.cur.answer)}><Volume2 />Ouvir de novo</Button><Button variant="ghost" onClick={() => void speak(run.cur.answer, { rate: 0.6 })}><Snail />Bem devagar</Button>
        <Button variant="ghost" onClick={() => setHint(true)} disabled={hint}>Dica (tradução)</Button></div>
      {hint && <p className="mt-2 text-sm text-muted">{run.cur.prompt}</p>}
      <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!res && text.trim()) setRes(compareWords(run.cur.answer, text)); }}>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Escreva em ${L.name}…`} lang={L.html} autoFocus disabled={!!res} autoComplete="off" autoCapitalize="off" spellCheck={false} />
        <Button type="submit" disabled={!!res || !text.trim()}><Check />Conferir</Button>
      </form>
      {res && <ItemFeedback ok={ok} last={run.last} onNext={() => { run.record(ok, Math.round(res.score * 100) + (hint ? 0 : 20)); run.next(); }}>
        <p className="mb-2 font-bold">{ok ? 'Perfeito!' : `${Math.round(res.score * 100)}% das palavras certas`}</p>
        <Words words={res.words} />
        {run.cur.explanation && <p className="mt-1 text-sm italic text-primary/80">{run.cur.explanation}</p>}
        <p className="mt-2 text-sm text-muted">{run.cur.prompt}</p>
      </ItemFeedback>}
    </Card>
  </div>;
}

