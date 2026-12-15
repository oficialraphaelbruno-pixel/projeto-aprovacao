import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Flame, Target, Brain, Clock, ListChecks, ClipboardList, Repeat, Bot, Gamepad2, CalendarRange, ChevronRight, Trophy, Sparkles, Heart, Timer, NotebookPen, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Progress, Ring, Stat, Badge, Button, ErrorState, Skeleton } from '@/components/ui';
import { ActivityArea } from '@/components/LazyCharts';
import { daysUntil, num, pct } from '@/lib/utils';
import { useMe } from '@/components/AppLayout';
import { BBMark } from '@/components/Logo';
import { useContest } from '@/hooks/useContest';
import { ContestUpdatesBanner } from '@/components/ContestUpdates';

interface Dash {
  level: { xp_total: number; level: number; streak_days: number; best_streak: number; nextLevelXp: number; currentLevelXp: number };
  placement?: { level: string } | null;
  today: { minutes: number; questions: number; correct: number; flashcards: number; xp: number; games?: number; game_questions?: number } | null;
  last14: Array<{ day: string; minutes: number; questions: number; correct: number }>;
  subjects: Array<{ slug: string; name: string; color: string; exam_questions: number; attempts: number; correct: number; topic_count?: number; topics_done?: number }>;
  missions: Array<{ id: number; period: string; title: string; target: number; progress: number; xp_reward: number; completed_at: string | null }>;
  profile: { display_name: string | null; exam_date: string | null; daily_minutes: number } | null;
  goals: Array<{ id: number; kind: string; title: string }>;
  pending: { flashcards_due: number; items_due: number; open_errors: number; flashcards_new: number };
  readiness: { index: number; parts: Record<string, number>; formula: string };
  recommendations: Array<{ title: string; reason: string; link: string }>;
  last_simulation: { title: string; score: number } | null;
  question_bank: number; official_questions: number; materials: number;
}
interface Quote { id: number; text: string; theme: string; index: number; total: number }

const SHORTCUTS = [
  { to: '/questoes', label: 'Questões', icon: ListChecks }, { to: '/simulados', label: 'Simulados', icon: ClipboardList }, { to: '/revisao', label: 'Revisão', icon: Repeat },
  { to: '/mentor', label: 'Mentor IA', icon: Bot }, { to: '/arena', label: 'Arena', icon: Gamepad2 }, { to: '/foco', label: 'Pomodoro', icon: Timer },
  { to: '/planejamento', label: 'Plano', icon: CalendarRange }, { to: '/caderno-de-erros', label: 'Erros', icon: NotebookPen },
];

export default function Dashboard() {
  const me = useMe(); const { active: contest } = useContest();
  const [offset, setOffset] = useState(0);
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dash>('/dashboard') });
  const quote = useQuery({ queryKey: ['quote', offset], queryFn: () => api<Quote>(`/quotes/today?offset=${offset}`), staleTime: Infinity, placeholderData: (p) => p });
  if (q.error) return <ErrorState error={q.error} retry={() => q.refetch()} />;
  const d = q.data;
  const name = d?.profile?.display_name ?? me.data?.user.name?.split(' ')[0] ?? '';
  const lang = contest?.kind === 'idioma';
  const days = lang ? null : daysUntil(contest?.examDate ?? d?.profile?.exam_date);
  const lvl = d?.level;
  const lvlPct = lvl ? ((lvl.xp_total - lvl.currentLevelXp) / Math.max(1, lvl.nextLevelXp - lvl.currentLevelXp)) * 100 : 0;
  const due = d ? Number(d.pending.flashcards_due) + Number(d.pending.items_due) : 0;
  const todayAcc = d?.today?.questions ? d.today.correct / d.today.questions : null;
  const hour = new Date().getHours();

  return <div className="space-y-6">
    <section className="relative overflow-hidden rounded-3xl bg-hero p-6 text-white shadow-xl sm:p-8 animate-fade-in">
      <div className="absolute -right-10 -top-10 size-56 rounded-full bg-bb-yellow/10 blur-2xl" />
      <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className="text-sm font-medium text-bb-yellow">{hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'}{name ? `, ${name}` : ''} 👋</p>
          <h1 className="mt-1 flex items-center gap-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{lang && contest?.icon ? <img src={contest.icon} alt="" className="size-12 rounded-xl" /> : contest?.kind === 'prefeitura' && contest.logo ? <img src={contest.logo} alt={contest.organization} className="h-12 w-auto rounded-xl bg-white px-2 py-1" /> : <BBMark className="size-10" />}<span>{String(contest?.theme.headline ?? 'Rumo à aprovação')}</span></h1>
          {quote.data && <figure className="mt-4 max-w-2xl">
            <blockquote className="text-base leading-relaxed text-white/90 sm:text-lg">“{quote.data.text}”</blockquote>
            <figcaption className="mt-2 flex items-center gap-3 text-xs text-white/60">
              <span className="capitalize">{quote.data.theme}</span><span>·</span><span>{quote.data.index}/{quote.data.total}</span>
              <button onClick={() => setOffset((o) => o + 1)} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white hover:bg-white/20"><RefreshCw className="size-3" />Outra frase</button>
            </figcaption>
          </figure>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild variant="accent"><Link to={lang ? '/trilhas' : '/planejamento'}><Sparkles />{lang ? 'Continuar o curso' : 'Sessão de estudo de hoje'}</Link></Button>
            <Button asChild variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/10"><Link to="/por-que-eu-quero-passar"><Heart />{lang ? 'Por que aprender?' : 'Por que eu quero passar?'}</Link></Button>
          </div>
        </div>
        <div className="flex items-center gap-5">
          <Ring value={d?.readiness.index ?? 0} size={136} stroke={11} track="rgb(255 255 255 / 0.15)" color="#fcfc30">
            <span className="text-3xl font-extrabold">{d?.readiness.index ?? '—'}</span><span className="text-[10px] font-semibold uppercase tracking-wider text-white/60">{lang ? 'Progresso' : 'Preparação'}</span>
          </Ring>
          <div className="space-y-2 text-sm">
            {days != null && <div><p className="text-3xl font-extrabold tabular-nums">{days > 0 ? days : 0}</p><p className="text-xs text-white/60">dias até a prova</p></div>}
            {days == null && !lang && <Link to="/configuracoes" className="text-xs text-bb-yellow underline">Definir data da prova</Link>}
            {lang && <Link to="/nivelamento" className="block"><p className="text-3xl font-extrabold">{d?.placement?.level ?? '?'}</p><p className="text-xs text-white/60 underline">{d?.placement ? 'seu nível · refazer teste' : 'fazer teste de nivelamento'}</p></Link>}
            <p className="flex items-center gap-1 font-semibold text-orange-300"><Flame className="size-4" />{lvl?.streak_days ?? 0} dia(s) seguidos</p>
          </div>
        </div>
      </div>
    </section>
    <ContestUpdatesBanner />

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {d ? <>
        <Stat label="Hoje" value={`${d.today?.minutes ?? 0} min`} hint={`Meta: ${d.profile?.daily_minutes ?? 120} min${d.today?.games ? ` · ${d.today.games} partida(s) na Arena` : ''}`} icon={Clock} />
        <Stat label={lang ? 'Exercícios hoje' : 'Questões hoje'} value={num(d.today?.questions ?? 0)} hint={`Acerto ${pct(todayAcc)}${d.today?.game_questions && !lang ? ` · ${d.today.game_questions} na Arena` : ''}`} icon={Target} tone="success" />
        <Stat label="Revisões pendentes" value={num(due)} hint={`${d.pending.flashcards_new} cartões novos`} icon={Brain} tone={due > 0 ? 'danger' : 'default'} />
        <Stat label={`Nível ${lvl?.level ?? 1}`} value={`${num(lvl?.xp_total ?? 0)} XP`} hint={<Progress value={lvlPct} className="mt-1.5 h-1.5" barClassName="from-amber-400 to-yellow-600" />} icon={Trophy} tone="gold" />
      </> : Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
    </div>

    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex-row items-center justify-between"><div><CardTitle>Ritmo dos últimos 14 dias</CardTitle><CardDescription>Minutos estudados e questões resolvidas (inclui as partidas da Arena)</CardDescription></div></CardHeader>
        <CardContent>{d ? <ActivityArea data={d.last14} /> : <Skeleton className="h-56" />}</CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Recomendações para agora</CardTitle><CardDescription>Calculadas a partir do seu desempenho</CardDescription></CardHeader>
        <CardContent className="space-y-2">
          {d?.recommendations.map((r) => <Link key={r.title} to={r.link} className="group flex items-start gap-3 rounded-xl border border-border p-3 transition hover:border-primary hover:bg-primary/5">
            <div className="mt-0.5 rounded-lg bg-primary/10 p-1.5 text-primary"><Sparkles className="size-4" /></div>
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{r.title}</p><p className="text-xs text-muted">{r.reason}</p></div><ChevronRight className="size-4 text-muted group-hover:text-primary" />
          </Link>)}
          {d && !d.recommendations.length && <p className="text-sm text-muted">Tudo em dia! Que tal um minissimulado?</p>}
        </CardContent>
      </Card>
    </div>

    <div className="grid gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader><CardTitle>Missões</CardTitle><CardDescription>Diárias e semanais · recompensas em XP</CardDescription></CardHeader>
        <CardContent className="space-y-3">{d?.missions.map((m) => <div key={m.id}>
          <div className="flex items-center justify-between gap-2 text-sm"><span className="flex items-center gap-1.5 font-medium">{m.completed_at ? <CheckCircle2 className="size-4 text-emerald-600" /> : <Badge variant={m.period === 'daily' ? 'muted' : 'navy'}>{m.period === 'daily' ? 'Dia' : 'Semana'}</Badge>}{m.title}</span><span className="text-xs font-semibold text-amber-600">+{m.xp_reward}</span></div>
          <Progress value={(m.progress / m.target) * 100} className="mt-1.5 h-1.5" /><p className="mt-0.5 text-right text-[11px] text-muted">{m.progress}/{m.target}</p>
        </div>)}</CardContent>
      </Card>
      <Card className="lg:col-span-2">
        {lang ? <><CardHeader className="flex-row items-center justify-between"><div><CardTitle>Unidades do curso</CardTitle><CardDescription>Lições concluídas por unidade</CardDescription></div><Button asChild size="sm" variant="ghost"><Link to="/trilhas">Ver curso</Link></Button></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">{d?.subjects.map((s) => { const tot = s.topic_count ?? 0; const dn = s.topics_done ?? 0; return <Link to={`/trilhas/${s.slug}`} key={s.slug} className="rounded-xl border border-border p-3 transition hover:border-primary">
          <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-semibold">{s.name}</p><Badge variant="muted">{dn}/{tot}</Badge></div>
          <Progress value={(dn / Math.max(1, tot)) * 100} className="mt-2" color={s.color} /><p className="mt-1 text-xs text-muted">{dn === tot && tot ? 'Unidade concluída' : dn ? `${dn} de ${tot} lições` : 'Ainda não iniciada'}</p>
        </Link>; })}</CardContent></> : <>
        <CardHeader className="flex-row items-center justify-between"><div><CardTitle>Disciplinas do edital</CardTitle><CardDescription>Taxa de acerto × peso no edital (questões)</CardDescription></div><Button asChild size="sm" variant="ghost"><Link to="/desempenho">Detalhes</Link></Button></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">{d?.subjects.map((s) => { const acc = s.attempts ? s.correct / s.attempts : null; return <Link to={`/trilhas/${s.slug}`} key={s.slug} className="rounded-xl border border-border p-3 transition hover:border-primary">
          <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-semibold">{s.name}</p><Badge variant="muted">{s.exam_questions}q</Badge></div>
          <Progress value={(acc ?? 0) * 100} className="mt-2" color={s.color} /><p className="mt-1 text-xs text-muted">{s.attempts ? `${pct(acc)} de acerto · ${s.attempts} resolvidas` : 'Ainda não praticada'}</p>
        </Link>; })}</CardContent></>}
      </Card>
    </div>

    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Atalhos</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-4 gap-2 sm:grid-cols-8">{SHORTCUTS.map((s) => <Link key={s.to} to={s.to} className="flex flex-col items-center gap-1.5 rounded-xl p-2 text-center text-xs font-semibold hover:bg-surface-2">
          <span className="rounded-xl bg-gradient-to-br from-bb-blue/15 to-bb-blue-dark/15 p-2.5 text-primary"><s.icon className="size-5" /></span>{s.label}</Link>)}</CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Base de estudo</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-muted">Questões no banco</span><b>{num(d?.question_bank)}</b></div>
          <div className="flex justify-between"><span className="text-muted">Oficiais importadas</span><b>{num(d?.official_questions)}</b></div>
          <div className="flex justify-between"><span className="text-muted">Materiais na biblioteca</span><b>{num(d?.materials)}</b></div>
          <div className="flex justify-between"><span className="text-muted">Último simulado</span><b>{d?.last_simulation ? `${Math.round(d.last_simulation.score)}%` : '—'}</b></div>
          {d && d.goals.length > 0 && <div className="border-t border-border pt-2"><p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Meus motivos</p>{d.goals.slice(0, 3).map((g) => <p key={g.id} className="flex items-center gap-1.5"><Heart className="size-3.5 text-rose-500" />{g.title}</p>)}</div>}
        </CardContent>
      </Card>
    </div>
  </div>;
}
