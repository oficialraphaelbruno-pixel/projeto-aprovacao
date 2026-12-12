import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { post } from '@/lib/api';
import { toast } from '@/components/ui';
import { useMe } from '@/components/AppLayout';
import { useActivityFeedback, type ActivityResult } from '@/hooks/useActivityFeedback';

export type PomodoroPhase = 'idle' | 'focus' | 'break';
interface PomodoroState {
  phase: PomodoroPhase; running: boolean; left: number; total: number; cycles: number;
  focusMin: number; breakMin: number; subject: string; setSubject: (s: string) => void;
  starting: boolean; start: () => void; toggle: () => void; stop: () => void;
}
const Ctx = createContext<PomodoroState | null>(null);

const BEEP = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

/**
 * Pomodoro global: continua rodando ao navegar entre páginas (mini timer flutuante) e em segundo plano.
 * A contagem usa o horário de término (não decrementos), então fica correta mesmo com a aba em segundo plano.
 * Os minutos de foco continuam validados no servidor contra o horário de início da sessão.
 */
export function PomodoroProvider({ children }: { children: ReactNode }) {
  const me = useMe(); const feedback = useActivityFeedback();
  const focusMin = Number(me.data?.profile?.pomodoro_focus ?? 25); const breakMin = Number(me.data?.profile?.pomodoro_break ?? 5);
  const [phase, setPhase] = useState<PomodoroPhase>('idle');
  const [running, setRunning] = useState(false);
  const [endsAt, setEndsAt] = useState(0);            // término previsto quando rodando
  const [remaining, setRemaining] = useState(focusMin * 60); // segundos restantes quando pausado/parado
  const [now, setNow] = useState(() => Date.now());
  const [subject, setSubject] = useState('');
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [cycles, setCycles] = useState(0);
  const focusStart = useRef(0); const elapsedFocus = useRef(0);

  useEffect(() => { if (phase === 'idle' && !running) setRemaining(focusMin * 60); }, [focusMin, phase, running]);

  const finish = useMutation({
    mutationFn: (v: { id: number; minutes: number }) => post<{ actualMinutes: number; activity: ActivityResult | null }>(`/study-sessions/${v.id}/finish`, { actualMinutes: v.minutes }),
    onSuccess: (r) => { if (r.actualMinutes > 0) feedback(r.activity, r.actualMinutes); },
    onError: (e) => toast((e as Error).message, { tone: 'error' }),
  });
  const startM = useMutation({
    mutationFn: () => post<{ id: number }>('/study-sessions', { kind: 'pomodoro', subjectSlug: subject || null, plannedMinutes: focusMin }),
    onSuccess: (s) => {
      setSessionId(s.id); setPhase('focus'); setRunning(true);
      focusStart.current = Date.now(); elapsedFocus.current = 0;
      setEndsAt(Date.now() + focusMin * 60_000); setNow(Date.now());
    },
    onError: (e) => toast((e as Error).message, { tone: 'error' }),
  });

  const focusMinutes = () => Math.round((elapsedFocus.current + (running ? Date.now() - focusStart.current : 0)) / 60000);
  const left = running ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : remaining;

  // relógio: atualiza a tela; a contagem real vem de endsAt
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    const onVis = () => setNow(Date.now());
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, [running]);

  // fim de fase
  useEffect(() => {
    if (!running || left > 0) return;
    try { void new Audio(BEEP).play().catch(() => undefined); } catch { /* sem áudio */ }
    if (phase === 'focus') {
      if (sessionId) finish.mutate({ id: sessionId, minutes: focusMinutes() });
      setSessionId(null); setCycles((c) => c + 1); setPhase('break');
      setEndsAt(Date.now() + breakMin * 60_000); setNow(Date.now());
      if ('Notification' in window && Notification.permission === 'granted') new Notification('Pomodoro concluído!', { body: `Pausa de ${breakMin} minutos.` });
      toast(`Foco concluído! Pausa de ${breakMin} min.`);
    } else {
      setPhase('idle'); setRunning(false); setRemaining(focusMin * 60);
      if ('Notification' in window && Notification.permission === 'granted') new Notification('Pausa encerrada', { body: 'Pronto para o próximo ciclo?' });
      toast('Pausa encerrada — pronto para o próximo ciclo?');
    }
  }, [left, running]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
    startM.mutate();
  };
  const toggle = () => {
    if (running) {
      if (phase === 'focus') elapsedFocus.current += Date.now() - focusStart.current;
      setRemaining(Math.max(1, Math.ceil((endsAt - Date.now()) / 1000))); setRunning(false);
    } else {
      if (phase === 'focus') focusStart.current = Date.now();
      setEndsAt(Date.now() + remaining * 1000); setNow(Date.now()); setRunning(true);
    }
  };
  const stop = () => {
    if (phase === 'focus' && sessionId) finish.mutate({ id: sessionId, minutes: Math.floor((elapsedFocus.current + (running ? Date.now() - focusStart.current : 0)) / 60000) });
    setSessionId(null); setRunning(false); setPhase('idle'); setRemaining(focusMin * 60);
  };

  // título da aba mostra o tempo (útil ao trocar de aba do navegador)
  const mm = String(Math.floor(left / 60)).padStart(2, '0'); const ss = String(left % 60).padStart(2, '0');
  useEffect(() => {
    document.title = phase !== 'idle' ? `${running ? '' : '⏸ '}${mm}:${ss} · ${phase === 'focus' ? 'Foco' : 'Pausa'}` : 'Projeto Aprovação';
  }, [mm, ss, running, phase]);
  useEffect(() => {
    if (phase === 'idle') return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [phase]);

  const total = (phase === 'break' ? breakMin : focusMin) * 60;
  const value: PomodoroState = { phase, running, left, total, cycles, focusMin, breakMin, subject, setSubject, starting: startM.isPending, start, toggle, stop };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePomodoro() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePomodoro fora do PomodoroProvider');
  return v;
}

export const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
