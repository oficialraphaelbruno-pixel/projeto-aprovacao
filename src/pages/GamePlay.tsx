/**
 * Arena do Conhecimento — motor dos 12 jogos. Toda a lógica roda no navegador com conteúdo já cadastrado no banco
 * (nenhuma chamada de IA por interação). Ao final, o resultado é enviado e validado no servidor; erros viram revisões.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Trophy, Flame, Timer, RotateCcw, CheckCircle2, XCircle, ArrowUp } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Button, Card, PageLoader, ErrorState, Badge, Progress } from '@/components/ui';
import { Latex, Markdown } from '@/components/Markdown';
import { cn, shuffle } from '@/lib/utils';
import { useActivityFeedback, type ActivityResult } from '@/hooks/useActivityFeedback';
import { useContest } from '@/hooks/useContest';
import { gameLabel } from '@/lib/games';
import { SpeakGame, OrderGame, DictationGame, makeNumberItems, type PhraseItem } from '@/features/language/LanguageGames';
import { makeKoreanNumberItems } from '@/lib/korean';

type Result = { gameQuestionId?: number | null; refType?: 'glossary' | 'formula' | 'question' | 'game'; refId?: number; correct: boolean; timeMs?: number };
interface QuizItem { id: number; prompt: string; answer: string; options: string[] | null; explanation: string | null; difficulty: number; src?: 'game' | 'question' }
interface PairItem { id: number; term: string; acronym: string | null; definition: string }
const META: Record<string, { name: string; mechanic: 'quiz' | 'truefalse' | 'memory' | 'match' | 'calc' | 'ladder' | 'speech' | 'order' | 'dictation' | 'numbers'; timer?: number; latex?: boolean }> = {
  'memoria-bancaria': { name: 'Memória Bancária', mechanic: 'memory' }, 'quem-faz-o-que': { name: 'Quem faz o quê?', mechanic: 'quiz' }, 'desafio-das-siglas': { name: 'Desafio das Siglas', mechanic: 'quiz', timer: 90 },
  'duelo-de-formulas': { name: 'Duelo de Fórmulas', mechanic: 'quiz', latex: true }, 'verdadeiro-ou-falso': { name: 'Verdadeiro ou Falso', mechanic: 'truefalse', timer: 75 }, 'complete-o-conceito': { name: 'Complete o Conceito', mechanic: 'quiz' },
  'quiz-relampago': { name: 'Quiz Relâmpago', mechanic: 'quiz', timer: 60 }, 'conecte-os-conceitos': { name: 'Conecte os Conceitos', mechanic: 'match' }, 'caca-a-pegadinha': { name: 'Caça à Pegadinha', mechanic: 'truefalse' },
  'simulador-de-agencia': { name: 'Simulador de Agência Bancária', mechanic: 'quiz' }, 'desafio-do-mercado': { name: 'Desafio do Mercado Financeiro', mechanic: 'calc', timer: 120 }, 'escada-da-aprovacao': { name: 'Escada da Aprovação', mechanic: 'ladder' },
  'fale-a-frase': { name: 'Fale a Frase', mechanic: 'speech' }, 'monte-a-frase': { name: 'Monte a Frase', mechanic: 'order' }, 'ouca-e-escreva': { name: 'Ouça e Escreva', mechanic: 'dictation' },
  'numeros-em-ingles': { name: 'Números em Inglês', mechanic: 'numbers' }, 'numeros-em-coreano': { name: 'Números em Coreano', mechanic: 'numbers' },
};

function useGameTimer(seconds: number | undefined, active: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(seconds ?? 0);
  const ended = useRef(false);
  useEffect(() => { if (!seconds || !active) return; const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); if (!ended.current) { ended.current = true; setTimeout(onEnd, 0); } return 0; } return l - 1; }), 1000); return () => clearInterval(t); }, [seconds, active]); // eslint-disable-line react-hooks/exhaustive-deps
  return left;
}

/** Tempo de leitura do feedback: 10 s para respostas curtas, 30 s para respostas/explicações longas. */
export const LONG_ANSWER_CHARS = 140;
export const feedbackSeconds = (...texts: Array<string | null | undefined>) => (texts.filter(Boolean).join(' ').length > LONG_ANSWER_CHARS ? 30 : 10);

/** Painel exibido após cada resposta (acerto ou erro), com contagem regressiva e botão Prosseguir (Enter/Espaço). */
function FeedbackPanel({ correct, title, children, seconds, onContinue, last }: { correct: boolean; title: string; children?: React.ReactNode; seconds: number; onContinue: () => void; last?: boolean }) {
  const [left, setLeft] = useState(seconds);
  const done = useRef(false);
  const go = useRef(onContinue); go.current = onContinue;
  const proceed = () => { if (done.current) return; done.current = true; go.current(); };
  useEffect(() => { const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); setTimeout(proceed, 0); return 0; } return l - 1; }), 1000); return () => clearInterval(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); proceed(); } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div role="status" aria-live="polite" className={cn('mt-4 rounded-xl border p-4 animate-pop', correct ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-red-500/40 bg-red-500/10')}>
    <p className={cn('flex items-center gap-2 font-bold', correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300')}>{correct ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}{title}</p>
    {children && <div className="mt-2 text-sm leading-relaxed">{children}</div>}
    <div className="mt-4 flex items-center gap-3">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-primary transition-all duration-1000 ease-linear" style={{ width: `${(left / seconds) * 100}%` }} /></div>
      <Button size="sm" onClick={proceed} autoFocus>{last ? 'Ver resultado' : 'Prosseguir'} <span className="tabular-nums opacity-70">({left}s)</span></Button>
    </div>
  </div>;
}

function Opt({ text, latex, state, onClick, disabled }: { text: string; latex?: boolean; state?: 'right' | 'wrong' | null; onClick: () => void; disabled?: boolean }) {
  return <button disabled={disabled} onClick={onClick} className={cn('flex w-full items-center gap-2 rounded-xl border-2 p-3 text-left text-sm font-medium transition active:scale-[0.99] disabled:cursor-default', state === 'right' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-900 dark:text-emerald-100' : state === 'wrong' ? 'border-red-500 bg-red-500/15 text-red-900 dark:text-red-100' : 'border-border bg-surface hover:border-primary', disabled && !state && 'opacity-60')}>
    <span className="flex-1">{latex ? <Latex src={text} /> : text}</span>
    {state === 'right' && <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />}{state === 'wrong' && <XCircle className="size-5 shrink-0 text-red-600" />}</button>;
}

/* ───────── Quiz / Escada / V-F ───────── */
function QuizGame({ items, meta, onFinish, ladder, tf }: { items: QuizItem[]; meta: typeof META[string]; onFinish: (r: Result[], score: number, streak: number) => void; ladder?: boolean; tf?: boolean }) {
  const [i, setI] = useState(0); const [picked, setPicked] = useState<string | null>(null); const [results, setResults] = useState<Result[]>([]);
  const [score, setScore] = useState(0); const [streak, setStreak] = useState(0); const [best, setBest] = useState(0); const [step, setStep] = useState(0); const [lives, setLives] = useState(3);
  const t0 = useRef(Date.now()); const doneRef = useRef(false);
  const finish = (rs = results, sc = score, b = best) => { if (doneRef.current) return; doneRef.current = true; onFinish(rs, sc, b); };
  const [next, setNext] = useState<null | { advance: () => void; last: boolean }>(null);
  const left = useGameTimer(meta.timer, !next, () => finish());
  const cur = items[i];
  const opts = useMemo(() => cur ? (tf ? ['Verdadeiro', 'Falso'] : cur.options ?? []) : [], [cur, tf]);
  if (!cur) return <Card className="p-6 text-center text-sm text-muted">Sem conteúdo disponível para este jogo ainda.</Card>;
  const choose = (o: string) => {
    if (picked) return;
    setPicked(o);
    const ok = o === cur.answer; const ns = ok ? streak + 1 : 0; const gained = ok ? 100 + Math.min(ns, 10) * 10 + (meta.timer ? 0 : 0) : 0;
    const r: Result = cur.src === 'question' ? { refType: 'question', refId: cur.id, correct: ok, timeMs: Date.now() - t0.current } : { gameQuestionId: cur.id > 0 ? cur.id : null, refType: 'game', correct: ok, timeMs: Date.now() - t0.current };
    const rs = [...results, r]; const sc = score + gained; const b = Math.max(best, ns); const st = ladder ? (ok ? step + 1 : Math.max(0, step - 1)) : step; const lv = ladder && !ok ? lives - 1 : lives;
    setResults(rs); setScore(sc); setStreak(ns); setBest(b); setStep(st); setLives(lv);
    const last = i + 1 >= items.length || Boolean(ladder && (lv <= 0 || st >= 10));
    setNext({ last, advance: () => { setNext(null); setPicked(null); t0.current = Date.now(); if (last) finish(rs, sc + (ladder ? st * 150 : 0), b); else setI(i + 1); } });
  };
  return <div className="mx-auto max-w-2xl">
    <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
      <Badge variant="muted">{i + 1}/{items.length}</Badge><span className="flex items-center gap-1 font-bold text-amber-600"><Trophy className="size-4" />{score}</span><span className="flex items-center gap-1 font-bold text-orange-500"><Flame className="size-4" />{streak}</span>
      {meta.timer && <span className={cn('ml-auto flex items-center gap-1 font-mono font-bold', left < 10 && 'text-red-600')}><Timer className="size-4" />{left}s</span>}
      {ladder && <span className="ml-auto text-xs font-semibold">Vidas: {'❤️'.repeat(Math.max(0, lives))}</span>}
    </div>
    {ladder && <div className="mb-4 flex items-end gap-1">{Array.from({ length: 10 }).map((_, k) => <div key={k} className={cn('flex-1 rounded-t-md transition-all', k < step ? 'bg-gradient-to-t from-emerald-600 to-emerald-400' : 'bg-surface-2')} style={{ height: 10 + k * 5 }} />)}<ArrowUp className="size-5 text-amber-500" /></div>}
    <Card className="p-6">
      <div className="mb-5 text-base font-semibold leading-relaxed"><Markdown text={cur.prompt} /></div>
      <div className={cn('grid gap-2', tf && 'grid-cols-2')}>{opts.map((o) => <Opt key={o} text={o} latex={meta.latex} disabled={!!picked} onClick={() => choose(o)} state={picked ? (o === cur.answer ? 'right' : o === picked ? 'wrong' : null) : null} />)}</div>
      {picked && next && <FeedbackPanel key={i} correct={picked === cur.answer} last={next.last} onContinue={next.advance}
        seconds={feedbackSeconds(meta.latex ? null : cur.answer, cur.explanation)} title={picked === cur.answer ? 'Resposta correta!' : 'Resposta incorreta'}>
        {picked !== cur.answer && <p className="mb-1"><b>Resposta correta:</b> {meta.latex ? <Latex src={cur.answer} /> : cur.answer}</p>}
        {cur.explanation && <p>{cur.explanation}</p>}
      </FeedbackPanel>}
    </Card>
  </div>;
}

/* ───────── Memória (pares sigla ↔ termo) ───────── */
function MemoryGame({ items, onFinish }: { items: PairItem[]; onFinish: (r: Result[], score: number, streak: number) => void }) {
  const pairs = items.slice(0, 8);
  const deck = useMemo(() => shuffle(pairs.flatMap((p) => [{ key: `a${p.id}`, pid: p.id, text: p.acronym ?? p.term }, { key: `t${p.id}`, pid: p.id, text: p.acronym ? p.term : p.definition }])), [items]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState<string[]>([]); const [found, setFound] = useState<Set<number>>(new Set()); const [moves, setMoves] = useState(0); const [misses, setMisses] = useState<Record<number, boolean>>({});
  const [fb, setFb] = useState<null | { correct: boolean; a: PairItem; b: PairItem; apply: () => void; last: boolean }>(null);
  const streakRef = useRef({ cur: 0, best: 0 });
  const click = (c: typeof deck[number]) => {
    if (fb || open.length === 2 || open.includes(c.key) || found.has(c.pid)) return;
    const nx = [...open, c.key]; setOpen(nx);
    if (nx.length === 2) {
      const mv = moves + 1; setMoves(mv);
      const [a, b] = nx.map((k) => deck.find((d) => d.key === k)!);
      const pa = pairs.find((p) => p.id === a.pid)!; const pb = pairs.find((p) => p.id === b.pid)!;
      if (a.pid === b.pid) {
        streakRef.current.cur++; streakRef.current.best = Math.max(streakRef.current.best, streakRef.current.cur);
        const f = new Set(found).add(a.pid); const last = f.size === pairs.length;
        setFb({ correct: true, a: pa, b: pb, last, apply: () => { setFound(f); setOpen([]); setFb(null); if (last) { const missed = Object.keys(misses).map(Number); onFinish([...pairs.map((p) => ({ refType: 'glossary' as const, refId: p.id, correct: true })), ...missed.map((id) => ({ refType: 'glossary' as const, refId: id, correct: false }))], Math.max(100, 2000 - (mv - pairs.length) * 60), streakRef.current.best); } } });
      } else {
        streakRef.current.cur = 0;
        const ms = { ...misses, [a.pid]: true, [b.pid]: true };
        setFb({ correct: false, a: pa, b: pb, last: false, apply: () => { setMisses(ms); setOpen([]); setFb(null); } });
      }
    }
  };
  const label = (p: PairItem) => (p.acronym ? `${p.acronym} — ${p.term}` : p.term);
  return <div><p className="mb-3 text-sm text-muted">Jogadas: {moves} · Pares: {found.size}/{pairs.length}</p>
    <div className="grid grid-cols-4 gap-2 sm:gap-3">{deck.map((c) => { const show = open.includes(c.key) || found.has(c.pid);
      return <button key={c.key} onClick={() => click(c)} className={cn('flex aspect-[4/3] items-center justify-center rounded-xl border p-2 text-center text-xs font-semibold transition sm:text-sm', show ? 'border-primary bg-primary/5' : 'border-border bg-gradient-to-br from-navy to-bb-blue-dark text-transparent', found.has(c.pid) && 'border-emerald-500 bg-emerald-500/10')}>
        {show ? c.text : '?'}</button>; })}</div>
    {fb && <FeedbackPanel key={moves} correct={fb.correct} last={fb.last} onContinue={fb.apply} title={fb.correct ? 'Par correto!' : 'Essas cartas não formam um par'}
      seconds={feedbackSeconds(fb.a.definition, fb.correct ? null : fb.b.definition)}>
      <p><b>{label(fb.a)}:</b> {fb.a.definition}</p>
      {!fb.correct && <p className="mt-1"><b>{label(fb.b)}:</b> {fb.b.definition}</p>}
    </FeedbackPanel>}</div>;
}

/* ───────── Conecte os conceitos ───────── */
function MatchGame({ items, onFinish }: { items: PairItem[]; onFinish: (r: Result[], score: number, streak: number) => void }) {
  const set = items.slice(0, 6);
  const defs = useMemo(() => shuffle(set), [items]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sel, setSel] = useState<number | null>(null); const [done, setDone] = useState<Record<number, boolean>>({}); const [wrong, setWrong] = useState<number | null>(null); const [errs, setErrs] = useState<Record<number, boolean>>({});
  const [fb, setFb] = useState<null | { correct: boolean; term: PairItem; picked: PairItem; apply: () => void; last: boolean; n: number }>(null);
  const pick = (defId: number) => {
    if (fb || sel == null || done[defId] !== undefined) return;
    const term = set.find((x) => x.id === sel)!; const picked = set.find((x) => x.id === defId)!; const n = Object.keys(done).length + Object.keys(errs).length + 1;
    if (defId === sel) {
      const d = { ...done, [sel]: true }; const last = Object.keys(d).length === set.length;
      setFb({ correct: true, term, picked, last, n, apply: () => { setDone(d); setSel(null); setFb(null); if (last) onFinish(set.map((s2) => ({ refType: 'glossary', refId: s2.id, correct: !errs[s2.id] })), set.filter((s2) => !errs[s2.id]).length * 200, set.length); } });
    } else {
      setWrong(defId); const e2 = { ...errs, [sel]: true };
      setFb({ correct: false, term, picked, last: false, n, apply: () => { setErrs(e2); setWrong(null); setFb(null); } });
    }
  };
  const label = (p: PairItem) => (p.acronym ? `${p.acronym} — ${p.term}` : p.term);
  return <div className="grid gap-4 sm:grid-cols-2">
    <div className="space-y-2">{set.map((s) => <button key={s.id} disabled={!!done[s.id] || !!fb} onClick={() => setSel(s.id)} className={cn('w-full rounded-xl border p-3 text-left text-sm font-semibold', sel === s.id ? 'border-primary bg-primary/10' : 'border-border bg-surface', done[s.id] && 'border-emerald-500 bg-emerald-500/10 opacity-70')}>{s.acronym ? `${s.acronym} — ${s.term}` : s.term}</button>)}</div>
    <div className="space-y-2">{defs.map((d) => <button key={d.id} disabled={!!done[d.id] || !!fb} onClick={() => pick(d.id)} className={cn('w-full rounded-xl border p-3 text-left text-xs', wrong === d.id ? 'border-red-500 bg-red-500/10' : 'border-border bg-surface hover:border-primary', done[d.id] && 'border-emerald-500 bg-emerald-500/10 opacity-70')}>{d.definition}…</button>)}</div>
    {fb && <div className="sm:col-span-2"><FeedbackPanel key={fb.n} correct={fb.correct} last={fb.last} onContinue={fb.apply} title={fb.correct ? 'Ligação correta!' : 'Ligação incorreta'}
      seconds={feedbackSeconds(fb.term.definition)}>
      <p><b>{label(fb.term)}:</b> {fb.term.definition}</p>
      {!fb.correct && <p className="mt-1 text-muted">A definição escolhida corresponde a <b>{label(fb.picked)}</b>.</p>}
    </FeedbackPanel></div>}
  </div>;
}

/* ───────── Desafio do Mercado (cálculos procedurais) ───────── */
function makeCalc() {
  const C = [1000, 2000, 5000, 10000, 20000][Math.floor(Math.random() * 5)]; const i = [1, 2, 3, 5, 10][Math.floor(Math.random() * 5)]; const n = [2, 3, 4, 6, 12][Math.floor(Math.random() * 5)];
  const type = Math.floor(Math.random() * 4);
  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  let prompt = ''; let ans = 0;
  if (type === 0) { prompt = `Juros simples: capital de ${fmt(C)} a ${i}% ao mês por ${n} meses. Qual o montante?`; ans = C * (1 + (i / 100) * n); }
  else if (type === 1) { prompt = `Juros compostos: ${fmt(C)} a ${i}% ao mês por ${n} meses. Qual o montante?`; ans = C * Math.pow(1 + i / 100, n); }
  else if (type === 2) { prompt = `Desconto comercial simples: título de ${fmt(C)} descontado ${n} meses antes a ${i}% a.m. Qual o valor líquido?`; ans = C * (1 - (i / 100) * n); }
  else { prompt = `Um produto de ${fmt(C)} sobe ${i * 2}% e depois cai ${i * 2}%. Qual o preço final?`; ans = C * (1 + (i * 2) / 100) * (1 - (i * 2) / 100); }
  const wrong = shuffle([ans * 1.1, ans * 0.9, type === 1 ? C * (1 + (i / 100) * n) : ans * 1.05, ans + C * 0.02]).slice(0, 3);
  const options = shuffle([ans, ...wrong]).map(fmt);
  return { id: 0, prompt, answer: fmt(ans), options, explanation: `Resposta: ${fmt(ans)}`, difficulty: 2 } as QuizItem;
}

export default function GamePlay() {
  const { slug = '' } = useParams(); const feedback = useActivityFeedback(); const { active } = useContest();
  const meta = META[slug] ? { ...META[slug], name: gameLabel(slug, active?.kind, { name: META[slug].name }).name } : undefined;
  const [round, setRound] = useState(0); const [summary, setSummary] = useState<{ score: number; correct: number; total: number; best?: number; xp?: number } | null>(null);
  const started = useRef(Date.now());
  const q = useQuery({ queryKey: ['game', slug, round, active?.slug], queryFn: () => api<{ kind: string; items: Array<QuizItem & PairItem> }>(`/games/${slug}/content?n=${slug === 'quiz-relampago' ? 30 : slug === 'escada-da-aprovacao' ? 20 : 12}`), enabled: !!meta && meta.mechanic !== 'numbers' && meta.mechanic !== 'calc', staleTime: 0, refetchOnWindowFocus: false });
  const calcItems = useMemo(() => (slug === 'numeros-em-ingles' ? makeNumberItems(10) as QuizItem[] : slug === 'numeros-em-coreano' ? makeKoreanNumberItems(10) as QuizItem[] : Array.from({ length: 10 }, makeCalc)), [round, slug]);
  const save = useMutation({ mutationFn: (b: { score: number; correct: number; wrong: number; maxStreak: number; results: Result[] }) => post<{ best: number; xpGained: number; activity: ActivityResult }>(`/games/${slug}/sessions`, { ...b, durationSeconds: Math.max(1, Math.round((Date.now() - started.current) / 1000)) }),
    onSuccess: (r) => { feedback(r.activity, r.xpGained); setSummary((s) => s && { ...s, best: r.best, xp: r.xpGained }); } });
  const finish = (results: Result[], score: number, streak: number) => {
    const correct = results.filter((r) => r.correct).length;
    setSummary({ score, correct, total: results.length });
    save.mutate({ score, correct, wrong: results.length - correct, maxStreak: streak, results });
  };
  if (!meta) return <ErrorState error={new Error('Jogo não encontrado')} />;
  const restart = () => { setSummary(null); started.current = Date.now(); setRound((r) => r + 1); };
  return <div>
    <Link to="/arena" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" />Arena</Link>
    <h1 className="mb-5 text-2xl font-extrabold">{meta.name}</h1>
    {summary ? <Card className="mx-auto max-w-md p-8 text-center animate-pop">
      <Trophy className="mx-auto size-12 text-amber-500" /><p className="mt-3 text-4xl font-extrabold">{summary.score}</p><p className="text-sm text-muted">pontos</p>
      <div className="my-5 flex justify-center gap-6 text-sm"><span className="flex items-center gap-1"><CheckCircle2 className="size-4 text-emerald-600" />{summary.correct}</span><span className="flex items-center gap-1"><XCircle className="size-4 text-red-600" />{summary.total - summary.correct}</span></div>
      <Progress value={(summary.correct / Math.max(1, summary.total)) * 100} />
      {summary.xp != null && <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-sm font-bold text-amber-700 dark:text-gold-soft">+{summary.xp} XP</p>}
      {summary.best != null && <p className="mt-3 text-sm">Recorde pessoal: <b>{summary.best}</b></p>}
      <p className="mt-2 text-xs text-muted">{save.isPending ? 'Salvando resultado…' : save.isSuccess ? 'Resultado salvo. Erros foram enviados para a revisão espaçada.' : save.isError ? 'Falha ao salvar o resultado.' : ''}</p>
      <div className="mt-6 flex justify-center gap-2"><Button onClick={restart}><RotateCcw />Jogar de novo</Button><Button asChild variant="outline"><Link to="/arena">Outros jogos</Link></Button></div>
    </Card> : meta.mechanic === 'calc' || meta.mechanic === 'numbers' ? <QuizGame key={round} items={calcItems} meta={meta} onFinish={finish} /> : q.isLoading ? <PageLoader /> : q.error ? <ErrorState error={q.error} /> :
      meta.mechanic === 'speech' ? <SpeakGame key={round} items={q.data!.items as unknown as PhraseItem[]} onFinish={finish} /> :
      meta.mechanic === 'order' ? <OrderGame key={round} items={q.data!.items as unknown as PhraseItem[]} onFinish={finish} /> :
      meta.mechanic === 'dictation' ? <DictationGame key={round} items={q.data!.items as unknown as PhraseItem[]} onFinish={finish} /> :
      meta.mechanic === 'memory' ? <MemoryGame key={round} items={q.data!.items} onFinish={finish} /> :
      meta.mechanic === 'match' ? <MatchGame key={round} items={q.data!.items} onFinish={finish} /> :
      <QuizGame key={round} items={q.data!.items} meta={meta} onFinish={finish} ladder={meta.mechanic === 'ladder'} tf={meta.mechanic === 'truefalse'} />}
  </div>;
}
