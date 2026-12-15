import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, CalendarClock, Briefcase, Landmark, Languages } from 'lucide-react';
import { useContest } from '@/hooks/useContest';
import { AppIcon } from '@/components/Logo';
import { Spinner, toast } from '@/components/ui';
import { daysUntil } from '@/lib/utils';

/** Escolha da área de estudo após o login. Cada concurso é uma área separada (disciplinas, materiais, questões e progresso). */
export default function ContestPicker() {
  const { contests, choose, active } = useContest(); const nav = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  return <div className="flex min-h-full items-center justify-center bg-[linear-gradient(135deg,#0b1660,#1c2a5e)] p-4">
    <div className="w-full max-w-5xl animate-fade-in">
      <div className="mb-8 flex flex-col items-center gap-3 text-center text-white">
        <AppIcon className="size-12" />
        <h1 className="text-2xl font-extrabold sm:text-3xl">O que vamos estudar hoje?</h1>
        <p className="max-w-lg text-sm text-white/70">Cada área é separada: disciplinas, apostilas, questões, lições, flashcards e progresso não se misturam. Você pode trocar a qualquer momento pelas abas no topo.</p>
      </div>
      <div className={`grid gap-5 ${contests.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>{contests.map((c) => { const d = daysUntil(c.examDate); const isBank = c.kind === 'bancario'; const isLang = c.kind === 'idioma';
        return <button key={c.slug} disabled={!!busy} onClick={async () => { setBusy(c.slug); try { await choose(c.slug); nav('/', { replace: true }); } catch (e) { toast('Não foi possível trocar', { tone: 'error', description: (e as Error).message }); setBusy(null); } }}
          className={`group relative overflow-hidden rounded-3xl border-2 bg-white p-6 text-left shadow-2xl transition hover:-translate-y-1 ${active?.slug === c.slug ? 'border-white' : 'border-transparent'}`}>
          <div className="absolute inset-x-0 top-0 h-2" style={{ background: isBank ? 'linear-gradient(90deg,#465eff,#fcfc30)' : isLang ? 'linear-gradient(90deg,#2b4a9b,#ffffff,#c8283c)' : 'linear-gradient(90deg,#2ea3da,#80b820,#f8d800,#e06010)' }} />
          <div className="flex h-20 items-center">{c.logo && <img src={c.kind === 'prefeitura' ? c.logo : c.icon ?? c.logo} alt={c.organization} className={c.kind === 'prefeitura' ? 'h-16 w-auto' : 'size-16 rounded-2xl'} />}</div>
          <p className="mt-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: c.theme.primary as string }}>{isBank ? <Landmark className="size-4" /> : isLang ? <Languages className="size-4" /> : <Briefcase className="size-4" />}{c.shortName}</p>
          <p className="mt-1 text-lg font-extrabold text-[#0b1660]">{isLang ? c.name : c.organization}</p>
          <p className="text-sm text-slate-600">{isLang ? 'Lições curtas, vocabulário, jogos, fala e escrita' : `${c.position}${c.board ? ` · ${c.board}` : ''}`}</p>
          {d != null && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"><CalendarClock className="size-3.5" />Prova em {new Date(`${c.examDate}T12:00:00`).toLocaleDateString('pt-BR')} · {d > 0 ? `${d} dias` : 'hoje'}</p>}
          <span className="mt-5 flex items-center gap-2 text-sm font-bold" style={{ color: c.theme.primary as string }}>{busy === c.slug ? <Spinner className="size-4" /> : <>{isLang ? `Estudar ${c.shortName.toLowerCase()}` : 'Estudar para este concurso'} <ArrowRight className="size-4 transition group-hover:translate-x-1" /></>}</span>
        </button>; })}</div>
    </div>
  </div>;
}
