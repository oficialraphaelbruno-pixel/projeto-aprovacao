import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Timer, Play, Pause, Square, Maximize, Coffee, Brain } from 'lucide-react';
import { post } from '@/lib/api';
import { Card, PageHeader, Button, Ring, Select, Field, toast } from '@/components/ui';
import { useSubjects } from '@/hooks/useSubjects';
import { useMe } from '@/components/AppLayout';
import { useActivityFeedback, type ActivityResult } from '@/hooks/useActivityFeedback';
import { cn } from '@/lib/utils';

/** Pomodoro + modo foco. Minutos efetivos são validados no servidor contra o horário de início. */
export default function Focus() {
  const me = useMe(); const subjects = useSubjects(); const feedback = useActivityFeedback();
  const focusMin = Number(me.data?.profile?.pomodoro_focus ?? 25); const breakMin = Number(me.data?.profile?.pomodoro_break ?? 5);
  const [phase, setPhase] = useState<'idle' | 'focus' | 'break'>('idle'); const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(focusMin * 60); const [subject, setSubject] = useState(''); const [sessionId, setSessionId] = useState<number | null>(null);
  const [cycles, setCycles] = useState(0); const [zen, setZen] = useState(false);
  const focusStart = useRef<number>(0); const elapsedFocus = useRef(0);
  useEffect(() => { if (phase === 'idle') setLeft(focusMin * 60); }, [focusMin, phase]);
  const start = useMutation({ mutationFn: () => post<{ id: number }>('/study-sessions', { kind: 'pomodoro', subjectSlug: subject || null, plannedMinutes: focusMin }), onSuccess: (s) => { setSessionId(s.id); setPhase('focus'); setRunning(true); focusStart.current = Date.now(); elapsedFocus.current = 0; } });
  const finish = useMutation({ mutationFn: (minutes: number) => post<{ actualMinutes: number; activity: ActivityResult | null }>(`/study-sessions/${sessionId}/finish`, { actualMinutes: minutes }),
    onSuccess: (r) => { if (r.actualMinutes > 0) feedback(r.activity, r.actualMinutes); setSessionId(null); }, onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((l) => {
      if (l > 1) return l - 1;
      if (phase === 'focus') {
        const mins = Math.round((elapsedFocus.current + Date.now() - focusStart.current) / 60000);
        finish.mutate(mins); setCycles((c) => c + 1); setPhase('break');
        try { new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=').play().catch(() => undefined); } catch { /* sem áudio */ }
        if ('Notification' in window && Notification.permission === 'granted') new Notification('Pomodoro concluído!', { body: `Pausa de ${breakMin} minutos.` });
        return breakMin * 60;
      }
      setPhase('idle'); setRunning(false); toast('Pausa encerrada — pronto para o próximo ciclo?');
      return focusMin * 60;
    }), 1000);
    return () => clearInterval(t);
  }, [running, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = (phase === 'break' ? breakMin : focusMin) * 60;
  const mm = String(Math.floor(left / 60)).padStart(2, '0'); const ss = String(left % 60).padStart(2, '0');
  const pause = () => { if (phase === 'focus') { if (running) elapsedFocus.current += Date.now() - focusStart.current; else focusStart.current = Date.now(); } setRunning((r) => !r); };
  const stop = () => { if (phase === 'focus' && sessionId) { const mins = Math.floor((elapsedFocus.current + (running ? Date.now() - focusStart.current : 0)) / 60000); finish.mutate(mins); } setRunning(false); setPhase('idle'); setLeft(focusMin * 60); };
  useEffect(() => { document.title = running ? `${mm}:${ss} · ${phase === 'focus' ? 'Foco' : 'Pausa'}` : 'Projeto Aprovação'; return () => { document.title = 'Projeto Aprovação'; }; }, [mm, ss, running, phase]);
  const timer = <div className="flex flex-col items-center gap-6">
    <Ring value={(1 - left / total) * 100} size={zen ? 300 : 240} stroke={14} color={phase === 'break' ? '#0ea5e9' : undefined}>
      <span className="font-mono text-5xl font-bold tabular-nums">{mm}:{ss}</span>
      <span className="mt-1 flex items-center gap-1 text-sm font-semibold text-muted">{phase === 'break' ? <><Coffee className="size-4" />Pausa</> : <><Brain className="size-4" />{phase === 'focus' ? 'Foco' : 'Pronto'}</>}</span>
    </Ring>
    <div className="flex gap-2">
      {phase === 'idle' ? <Button size="lg" variant="accent" onClick={() => { if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission(); start.mutate(); }} loading={start.isPending}><Play />Iniciar foco</Button> :
        <><Button size="lg" variant="outline" onClick={pause}>{running ? <><Pause />Pausar</> : <><Play />Retomar</>}</Button><Button size="lg" variant="ghost" onClick={stop}><Square />Encerrar</Button></>}
      <Button size="lg" variant="ghost" onClick={() => setZen((z) => !z)} aria-label="Modo foco"><Maximize /></Button>
    </div>
    <p className="text-sm text-muted">{cycles} ciclo(s) concluído(s) hoje nesta tela · {focusMin}/{breakMin} min</p>
  </div>;
  if (zen) return <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg p-6"><p className="mb-8 text-sm font-semibold uppercase tracking-widest text-muted">Modo foco</p>{timer}</div>;
  return <div>
    <PageHeader icon={Timer} title="Pomodoro e modo foco" description="O tempo de foco é registrado no servidor e conta para metas, missões, ciclo de estudos e XP." />
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card className={cn('flex items-center justify-center p-10')}>{timer}</Card>
      <Card className="h-fit p-5 space-y-4">
        <Field label="Disciplina desta sessão"><Select value={subject} onChange={(e) => setSubject(e.target.value)} disabled={phase !== 'idle'}><option value="">Geral</option>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select></Field>
        <p className="text-sm text-muted">Ajuste a duração do foco e da pausa em Configurações. Dica: celular longe e uma meta clara para o ciclo.</p>
      </Card>
    </div>
  </div>;
}
