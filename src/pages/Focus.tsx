import { useState } from 'react';
import { Timer, Play, Pause, Square, Maximize, Coffee, Brain, PictureInPicture2 } from 'lucide-react';
import { Card, PageHeader, Button, Ring, Select, Field } from '@/components/ui';
import { useSubjects } from '@/hooks/useSubjects';
import { usePomodoro, fmtClock } from '@/hooks/usePomodoro';
import { openPomodoroPip, pipSupported } from '@/components/MiniPomodoro';

/** Pomodoro + modo foco. O timer é global: continua no rodapé ao trocar de página. Minutos validados no servidor. */
export default function Focus() {
  const subjects = useSubjects(); const p = usePomodoro();
  const [zen, setZen] = useState(false);
  const timer = <div className="flex flex-col items-center gap-6">
    <Ring value={(1 - p.left / p.total) * 100} size={zen ? 300 : 240} stroke={14} color={p.phase === 'break' ? '#0ea5e9' : undefined}>
      <span className="font-mono text-5xl font-bold tabular-nums">{fmtClock(p.left)}</span>
      <span className="mt-1 flex items-center gap-1 text-sm font-semibold text-muted">{p.phase === 'break' ? <><Coffee className="size-4" />Pausa</> : <><Brain className="size-4" />{p.phase === 'focus' ? (p.running ? 'Foco' : 'Foco · pausado') : 'Pronto'}</>}</span>
    </Ring>
    <div className="flex flex-wrap justify-center gap-2">
      {p.phase === 'idle' ? <Button size="lg" variant="accent" onClick={p.start} loading={p.starting}><Play />Iniciar foco</Button> :
        <><Button size="lg" variant="outline" onClick={p.toggle}>{p.running ? <><Pause />Pausar</> : <><Play />Retomar</>}</Button><Button size="lg" variant="ghost" onClick={p.stop}><Square />Encerrar</Button></>}
      {p.phase !== 'idle' && pipSupported() && <Button size="lg" variant="ghost" onClick={openPomodoroPip} title="Abre uma janelinha que fica por cima de outros programas"><PictureInPicture2 />Janela flutuante</Button>}
      <Button size="lg" variant="ghost" onClick={() => setZen((z) => !z)} aria-label="Modo foco"><Maximize /></Button>
    </div>
    <p className="text-sm text-muted">{p.cycles} ciclo(s) concluído(s) nesta sessão · {p.focusMin}/{p.breakMin} min</p>
  </div>;
  if (zen) return <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg p-6"><p className="mb-8 text-sm font-semibold uppercase tracking-widest text-muted">Modo foco</p>{timer}</div>;
  return <div>
    <PageHeader icon={Timer} title="Pomodoro e modo foco" description="O tempo de foco é registrado no servidor e conta para metas, missões, ciclo de estudos e XP." />
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="flex items-center justify-center p-10">{timer}</Card>
      <Card className="h-fit space-y-4 p-5">
        <Field label="Disciplina desta sessão"><Select value={p.subject} onChange={(e) => p.setSubject(e.target.value)} disabled={p.phase !== 'idle'}><option value="">Geral</option>{subjects.data?.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select></Field>
        <p className="text-sm text-muted">Pode navegar à vontade: o timer continua num mini relógio no rodapé, e o tempo aparece no título da aba do navegador.{pipSupported() ? ' Com “Janela flutuante”, ele fica por cima de outros programas.' : ''}</p>
        <p className="text-sm text-muted">Ajuste a duração do foco e da pausa em Configurações.</p>
      </Card>
    </div>
  </div>;
}
