import { lazy, Suspense, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard, Route as RouteIcon, Library, ListChecks, FileClock, ClipboardList, NotebookPen, Layers, Repeat, CalendarRange, Timer, Bot, ScrollText,
  BookA, Sigma, PenLine, Newspaper, ScanSearch, BarChart3, Gamepad2, Trophy, Heart, Settings, Wallet, Upload, ShieldCheck, Menu, X, LogOut, Sun, Moon, Flame, Sparkles,
} from 'lucide-react';
import { api } from '@/lib/api';
import { signOut } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';
import { Logo } from './Logo';
import { useContest } from '@/hooks/useContest';
import { Landmark, Building2, Languages, Users, GraduationCap, MessagesSquare } from 'lucide-react';
import { PomodoroProvider } from '@/hooks/usePomodoro';
import { MiniPomodoro } from '@/components/MiniPomodoro';
import { PageLoader } from './ui';

const ChatWidget = lazy(() => import('./ChatWidget'));

/** `hide`: tipos de área onde o item não aparece; `only`: só aparece nesses tipos; `alt`: rótulo por tipo de área. */
type Item = { to: string; label: string; icon: React.ComponentType<{ className?: string }>; hide?: string[]; only?: string[]; alt?: Record<string, string> };
const EXAM_ONLY = ['idioma'];
const NAV: Array<{ group: string; items: Item[]; admin?: boolean }> = [
  { group: 'Início', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }, { to: '/por-que-eu-quero-passar', label: 'Por que eu quero passar?', icon: Heart, alt: { idioma: 'Por que aprender?' } }] },
  { group: 'Estudar', items: [
    { to: '/trilhas', label: 'Trilhas e conteúdo', icon: RouteIcon, alt: { idioma: 'Curso: lições' } }, { to: '/biblioteca', label: 'Biblioteca', icon: Library }, { to: '/resumos', label: 'Resumos e mapas', icon: ScrollText },
    { to: '/glossario', label: 'Glossário', icon: BookA, alt: { idioma: 'Vocabulário' } }, { to: '/formulas', label: 'Fórmulas e calculadoras', icon: Sigma, hide: EXAM_ONLY }, { to: '/atualidades', label: 'Atualidades', icon: Newspaper, hide: EXAM_ONLY },
  ] },
  { group: 'Praticar', items: [
    { to: '/nivelamento', label: 'Teste de nivelamento', icon: GraduationCap, only: ['idioma'] }, { to: '/conversa', label: 'Conversa por voz (IA)', icon: MessagesSquare, only: ['idioma'] },
    { to: '/arena', label: 'Jogos e exercícios', icon: Gamepad2, only: ['idioma'] }, { to: '/escrita', label: 'Escrita com correção', icon: PenLine, only: ['idioma'] },
    { to: '/questoes', label: 'Banco de questões', icon: ListChecks, hide: EXAM_ONLY }, { to: '/provas-anteriores', label: 'Provas anteriores', icon: FileClock, hide: EXAM_ONLY }, { to: '/simulados', label: 'Simulados', icon: ClipboardList, hide: EXAM_ONLY },
    { to: '/caderno-de-erros', label: 'Caderno de erros', icon: NotebookPen, hide: EXAM_ONLY }, { to: '/redacao', label: 'Redação', icon: PenLine, hide: EXAM_ONLY },
  ] },
  { group: 'Memorizar', items: [{ to: '/revisao', label: 'Revisão espaçada', icon: Repeat }, { to: '/flashcards', label: 'Flashcards', icon: Layers }, { to: '/arena', label: 'Arena do Conhecimento', icon: Gamepad2, hide: EXAM_ONLY }] },
  { group: 'Organizar', items: [{ to: '/planejamento', label: 'Planejamento e ciclo', icon: CalendarRange, hide: EXAM_ONLY }, { to: '/foco', label: 'Pomodoro e foco', icon: Timer }, { to: '/mentor', label: 'Mentor IA', icon: Bot, alt: { idioma: 'Professor IA' } }] },
  { group: 'Evoluir', items: [{ to: '/desempenho', label: 'Desempenho', icon: BarChart3 }, { to: '/raio-x', label: 'Raio-X da banca', icon: ScanSearch, hide: EXAM_ONLY }, { to: '/conquistas', label: 'Conquistas e níveis', icon: Trophy }] },
  { group: 'Administração', admin: true, items: [{ to: '/admin/usuarios', label: 'Usuários e acessos', icon: Users }, { to: '/admin/custos', label: 'Central de Consumo e Custos', icon: Wallet }, { to: '/admin/materiais', label: 'Materiais e processamento', icon: Upload }, { to: '/admin/sistema', label: 'Sistema e segurança', icon: ShieldCheck }] },
];
const MOBILE = [{ to: '/', label: 'Início', icon: LayoutDashboard }, { to: '/questoes', label: 'Questões', icon: ListChecks }, { to: '/revisao', label: 'Revisão', icon: Repeat }, { to: '/arena', label: 'Arena', icon: Gamepad2 }];
const MOBILE_IDIOMA = [{ to: '/', label: 'Início', icon: LayoutDashboard }, { to: '/trilhas', label: 'Lições', icon: RouteIcon }, { to: '/revisao', label: 'Revisão', icon: Repeat }, { to: '/arena', label: 'Jogos', icon: Gamepad2 }];
const visible = (it: Item, kind?: string) => (!it.only || (kind != null && it.only.includes(kind))) && !(kind && it.hide?.includes(kind));

export interface Me { user: { id: string; email: string; name: string | null; role: 'student' | 'admin' }; profile: Record<string, unknown> | null }
export function useMe() { return useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/me'), staleTime: 300_000 }); }

function Sidebar({ onNavigate, isAdmin }: { onNavigate?: () => void; isAdmin: boolean }) {
  const kind = useContest().active?.kind;
  return <nav className="flex flex-col gap-5 px-3 pb-6" aria-label="Navegação principal">
    {NAV.filter((g) => (!g.admin || isAdmin) && g.items.some((it) => visible(it, kind))).map((g) => <div key={g.group}>
      <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/40">{g.group}</p>
      <div className="flex flex-col gap-0.5">{g.items.filter((it) => visible(it, kind)).map((it) => <NavLink key={it.to} to={it.to} end={it.to === '/'} onClick={onNavigate}
        className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white/70 transition hover:bg-white/5 hover:text-white', isActive && 'bg-gradient-to-r from-bb-yellow/25 to-bb-yellow/5 text-bb-yellow shadow-inner ring-1 ring-bb-yellow/20')}>
        <it.icon className="size-4 shrink-0" />{(kind && it.alt?.[kind]) ?? it.label}</NavLink>)}</div>
    </div>)}
  </nav>;
}

/** Abas de concurso: cada aba abre uma área separada (nada se mistura). */
function ContestTabs({ className }: { className?: string }) {
  const { contests, active, choose } = useContest(); const nav = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  if (contests.length < 2) return null;
  return <div role="tablist" aria-label="Concurso" className={cn('inline-flex rounded-xl border border-border bg-surface p-1', className)}>
    {contests.map((c) => { const on = active?.slug === c.slug; const Icon = c.kind === 'bancario' ? Landmark : c.kind === 'idioma' ? Languages : Building2;
      return <button key={c.slug} role="tab" aria-selected={on} disabled={busy !== null} onClick={async () => { if (on) return; setBusy(c.slug); try { await choose(c.slug); nav('/'); } finally { setBusy(null); } }}
        className={cn('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm', on ? 'bg-primary text-primary-fg shadow-sm' : 'text-muted hover:text-fg')}>
        {c.icon ? <img src={c.icon} alt="" className="size-5 rounded bg-white object-contain" /> : <Icon className="size-4" />}{busy === c.slug ? 'Abrindo…' : c.shortName}</button>; })}
  </div>;
}

export function AppLayout() {
  const [open, setOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const nav = useNavigate();
  const loc = useLocation();
  const me = useMe();
  const dash = useQuery({ queryKey: ['dashboard'], queryFn: () => api<{ level: { level: number; streak_days: number; xp_total: number } }>('/dashboard'), staleTime: 60_000 });
  const isAdmin = me.data?.user.role === 'admin';
  const { active } = useContest();
  const dark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches);
  const hideChat = loc.pathname.startsWith('/mentor') || /^\/simulados\/\d+/.test(loc.pathname);

  return <PomodoroProvider><div className="flex min-h-full">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col bg-navy text-white lg:flex">
      <div className="px-6 py-5"><Logo bb /></div>
      <div className="flex-1 overflow-y-auto scrollbar-thin"><Sidebar isAdmin={isAdmin} /></div>
      <p className="border-t border-white/10 px-6 py-3 text-[10px] leading-snug text-white/40">{String(active?.theme.disclaimer ?? 'Plataforma pessoal de estudos.')}</p>
    </aside>
    {open && <div className="fixed inset-0 z-40 lg:hidden">
      <div className="absolute inset-0 bg-navy/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <aside className="absolute inset-y-0 left-0 flex w-80 max-w-[85%] flex-col bg-navy text-white animate-fade-in">
        <div className="flex items-center justify-between px-5 py-4"><Logo bb /><button className="rounded-lg p-2 hover:bg-white/10" onClick={() => setOpen(false)} aria-label="Fechar menu"><X className="size-5" /></button></div>
        <div className="flex-1 overflow-y-auto"><Sidebar isAdmin={isAdmin} onNavigate={() => setOpen(false)} /></div>
      </aside>
    </div>}
    <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-bg/80 px-4 backdrop-blur-xl sm:px-6">
        <button className="rounded-lg p-2 hover:bg-surface-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu className="size-5" /></button>
        <div className="lg:hidden"><Logo compact bb /></div>
        <ContestTabs className="hidden sm:inline-flex" />
        <div className="ml-auto flex items-center gap-2">
          {dash.data && <div className="hidden items-center gap-3 rounded-xl border border-border bg-surface px-3 py-1.5 text-sm sm:flex">
            <span className="flex items-center gap-1 font-semibold text-orange-500"><Flame className="size-4" />{dash.data.level.streak_days ?? 0}</span>
            <span className="h-4 w-px bg-border" />
            <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-gold-soft"><Sparkles className="size-4" />Nível {dash.data.level.level ?? 1}</span>
          </div>}
          <button className="rounded-xl p-2 hover:bg-surface-2" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label="Alternar tema">{dark ? <Sun className="size-5" /> : <Moon className="size-5" />}</button>
          <NavLink to="/configuracoes" className="rounded-xl p-2 hover:bg-surface-2" aria-label="Configurações"><Settings className="size-5" /></NavLink>
          <button className="rounded-xl p-2 hover:bg-surface-2" aria-label="Sair" onClick={async () => { await signOut(); nav('/login'); }}><LogOut className="size-5" /></button>
        </div>
      </header>
      <div className="flex justify-center border-b border-border bg-bg/80 px-4 py-2 sm:hidden"><ContestTabs /></div>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-10"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
    </div>
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Navegação rápida">
      {(active?.kind === 'idioma' ? MOBILE_IDIOMA : MOBILE).map((m) => <NavLink key={m.to} to={m.to} end={m.to === '/'} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-muted', isActive && 'text-primary')}><m.icon className="size-5" />{m.label}</NavLink>)}
      <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-muted"><Menu className="size-5" />Mais</button>
    </nav>
    {!hideChat && <Suspense fallback={null}><ChatWidget /></Suspense>}
    <MiniPomodoro />
  </div></PomodoroProvider>;
}
