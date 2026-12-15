import { useState } from 'react';
import { Link } from 'react-router';
import { Volume2, Lightbulb, CheckCircle2, ChevronDown, Gamepad2, Mic } from 'lucide-react';
import { Card, Badge, Button } from '@/components/ui';
import type { Subject } from '@/hooks/useSubjects';
import { speak, ttsSupported } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/hooks/useContest';

type Topic = Subject['topics'][number];

export function SpeakButton({ text, className, label }: { text: string; className?: string; label?: string }) {
  if (!ttsSupported()) return null;
  return <button type="button" onClick={() => void speak(text)} className={cn('inline-flex shrink-0 items-center gap-1 rounded-full p-1.5 text-primary hover:bg-primary/10', className)} aria-label={`Ouvir: ${text}`} title="Ouvir a pronúncia">
    <Volume2 className="size-4" />{label && <span className="text-xs font-semibold">{label}</span>}</button>;
}

/** Lições curtas de idioma: explicação, pontos-chave, exemplos com áudio e dica. */
export function LessonList({ topics, onStatus }: { topics: Topic[]; onStatus: (id: number, status: string) => void }) {
  const L = useLanguage();
  const firstOpen = topics.find((t) => t.status !== 'reviewed' && t.status !== 'mastered')?.id ?? topics[0]?.id;
  const [open, setOpen] = useState<number | null>(firstOpen ?? null);
  return <div className="space-y-3">{topics.map((t, i) => {
    const l = t.lesson; const done = t.status === 'reviewed' || t.status === 'mastered'; const isOpen = open === t.id;
    return <Card key={t.id} className={cn('overflow-hidden', done && 'border-emerald-500/40')}>
      <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setOpen(isOpen ? null : t.id)} aria-expanded={isOpen}>
        <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold', done ? 'bg-emerald-500/15 text-emerald-600' : 'bg-primary/10 text-primary')}>{done ? <CheckCircle2 className="size-4" /> : i + 1}</span>
        <span className="min-w-0 flex-1"><span className="block font-bold">{t.name}</span>{l && !isOpen && <span className="block truncate text-xs text-muted">{l.intro}</span>}</span>
        {done ? <Badge variant="success">Concluída</Badge> : t.status === 'studying' ? <Badge variant="warning">Estudando</Badge> : null}
        <ChevronDown className={cn('size-4 shrink-0 text-muted transition', isOpen && 'rotate-180')} />
      </button>
      {isOpen && l && <div className="space-y-4 border-t border-border p-4 sm:p-5 animate-fade-in">
        <p className="leading-relaxed">{l.intro}</p>
        <ul className="space-y-1.5">{l.points.map((p) => <li key={p} className="flex gap-2 text-sm leading-relaxed"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />{p}</li>)}</ul>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Exemplos · toque no alto-falante para ouvir</p>
          <div className="divide-y divide-border rounded-xl border border-border">{l.examples.map((e) => <div key={e.en} className="flex items-center gap-2 px-3 py-2">
            <SpeakButton text={e.en} />
            <div className="min-w-0"><p className="font-semibold" lang={L.html}>{e.en}</p>{e.rom && <p className="text-xs italic text-primary/80">{e.rom}</p>}<p className="text-sm text-muted">{e.pt}</p></div>
          </div>)}</div>
        </div>
        {l.tip && <p className="flex gap-2 rounded-xl bg-amber-500/10 p-3 text-sm"><Lightbulb className="size-4 shrink-0 text-amber-600" />{l.tip}</p>}
        <div className="flex flex-wrap gap-2">
          {!done && <Button size="sm" variant="accent" onClick={() => onStatus(t.id, 'reviewed')}><CheckCircle2 />Concluí esta lição</Button>}
          {done && <Button size="sm" variant="ghost" onClick={() => onStatus(t.id, 'studying')}>Marcar para rever</Button>}
          <Button asChild size="sm" variant="outline"><Link to="/arena/fale-a-frase"><Mic />Treinar a fala</Link></Button>
          <Button asChild size="sm" variant="outline"><Link to="/arena"><Gamepad2 />Exercícios</Link></Button>
        </div>
      </div>}
    </Card>; })}</div>;
}
