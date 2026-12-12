import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router';
import { Brain, Coffee, Pause, Play, Square, PictureInPicture2, Maximize2 } from 'lucide-react';
import { usePomodoro, fmtClock } from '@/hooks/usePomodoro';
import { cn } from '@/lib/utils';

interface DocPip { requestWindow: (o: { width: number; height: number }) => Promise<Window> }
const docPip = () => (typeof window !== 'undefined' ? (window as unknown as { documentPictureInPicture?: DocPip }).documentPictureInPicture : undefined);
/** Janela flutuante sobre outros programas (Document Picture-in-Picture: Chrome/Edge no computador). */
export const pipSupported = () => Boolean(docPip());
export const PIP_EVENT = 'pa:pomodoro-pip';
export const openPomodoroPip = () => window.dispatchEvent(new Event(PIP_EVENT));

function Controls({ big = false }: { big?: boolean }) {
  const p = usePomodoro();
  const b = cn('inline-flex items-center justify-center rounded-full hover:bg-surface-2', big ? 'size-10' : 'size-8');
  return <div className="flex items-center gap-1">
    <button className={b} onClick={p.toggle} aria-label={p.running ? 'Pausar' : 'Retomar'} title={p.running ? 'Pausar' : 'Retomar'}>{p.running ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
    <button className={b} onClick={p.stop} aria-label="Encerrar" title="Encerrar"><Square className="size-4" /></button>
  </div>;
}

function PipView() {
  const p = usePomodoro();
  const pct = p.total ? (1 - p.left / p.total) * 100 : 0;
  return <div className="flex h-screen flex-col items-center justify-center gap-2 bg-bg p-3 text-fg">
    <p className={cn('flex items-center gap-1 text-xs font-bold uppercase tracking-wider', p.phase === 'break' ? 'text-sky-500' : 'text-primary')}>{p.phase === 'break' ? <><Coffee className="size-3.5" />Pausa</> : <><Brain className="size-3.5" />Foco</>}{!p.running && ' · pausado'}</p>
    <p className="font-mono text-5xl font-bold tabular-nums">{fmtClock(p.left)}</p>
    <div className="h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-surface-2"><div className={cn('h-full rounded-full', p.phase === 'break' ? 'bg-sky-500' : 'bg-primary')} style={{ width: `${pct}%` }} /></div>
    <Controls big />
  </div>;
}

/** Mini timer fixo no rodapé quando o Pomodoro está ativo e você está em outra página. */
export function MiniPomodoro() {
  const p = usePomodoro(); const loc = useLocation();
  const [pip, setPip] = useState<Window | null>(null);

  useEffect(() => {
    const open = async () => {
      const api = docPip(); if (!api || pip) return;
      const w = await api.requestWindow({ width: 280, height: 190 });
      for (const el of Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))) w.document.head.appendChild(el.cloneNode(true));
      w.document.documentElement.className = document.documentElement.className;
      Object.assign(w.document.documentElement.dataset, document.documentElement.dataset);
      w.document.title = 'Pomodoro';
      w.addEventListener('pagehide', () => setPip(null));
      setPip(w);
    };
    const h = () => { void open().catch(() => undefined); };
    window.addEventListener(PIP_EVENT, h);
    return () => window.removeEventListener(PIP_EVENT, h);
  }, [pip]);
  // fecha a janela flutuante quando o ciclo termina/é encerrado
  useEffect(() => { if (p.phase === 'idle' && pip) { pip.close(); setPip(null); } }, [p.phase, pip]);

  const show = p.phase !== 'idle' && !loc.pathname.startsWith('/foco') && !pip;
  const pct = p.total ? (1 - p.left / p.total) * 100 : 0;
  return <>
    {pip && createPortal(<PipView />, pip.document.body)}
    {show && <div role="timer" aria-label="Pomodoro em andamento" className="fixed bottom-20 left-4 z-40 w-[15.5rem] overflow-hidden rounded-2xl border border-border bg-surface shadow-xl animate-fade-in lg:bottom-6 lg:left-[19.5rem]">
      <div className="flex items-center gap-2 px-3 py-2">
        <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', p.phase === 'break' ? 'bg-sky-500/15 text-sky-600' : 'bg-primary/10 text-primary')}>{p.phase === 'break' ? <Coffee className="size-4" /> : <Brain className="size-4" />}</span>
        <Link to="/foco" className="min-w-0 flex-1 leading-tight" title="Abrir o Pomodoro">
          <span className="block font-mono text-xl font-bold tabular-nums">{fmtClock(p.left)}</span>
          <span className="block text-[11px] text-muted">{p.phase === 'break' ? 'Pausa' : 'Foco'}{p.running ? '' : ' · pausado'}</span>
        </Link>
        <Controls />
        {pipSupported()
          ? <button className="inline-flex size-8 items-center justify-center rounded-full hover:bg-surface-2" onClick={openPomodoroPip} aria-label="Janela flutuante" title="Janela flutuante (fica por cima de outros programas)"><PictureInPicture2 className="size-4" /></button>
          : <Link to="/foco" className="inline-flex size-8 items-center justify-center rounded-full hover:bg-surface-2" aria-label="Abrir o Pomodoro"><Maximize2 className="size-4" /></Link>}
      </div>
      <div className="h-1 bg-surface-2"><div className={cn('h-full transition-[width] duration-500', p.phase === 'break' ? 'bg-sky-500' : 'bg-primary')} style={{ width: `${pct}%` }} /></div>
    </div>}
  </>;
}
