import { useQuery } from '@tanstack/react-query';
import { Trophy, Award, Footprints, Target, ClipboardCheck, Medal, Brain, Sparkles, Flame, FlameKindling, Timer, Clock, Gamepad2, Crown, type LucideIcon } from 'lucide-react';
const ICONS: Record<string, LucideIcon> = { footprints: Footprints, target: Target, trophy: Trophy, 'clipboard-check': ClipboardCheck, medal: Medal, brain: Brain, sparkles: Sparkles, flame: Flame, 'flame-kindling': FlameKindling, timer: Timer, clock: Clock, 'gamepad-2': Gamepad2, crown: Crown };
import { api } from '@/lib/api';
import { Card, PageHeader, PageLoader, Progress, Badge } from '@/components/ui';
import { cn, fmtDate, num } from '@/lib/utils';

interface G { level: { xp_total: number; level: number; streak_days: number; best_streak: number } | null; nextLevelXp: number; currentLevelXp: number;
  achievements: Array<{ slug: string; name: string; description: string; icon: string; xp: number; unlocked_at: string | null }>; history: Array<{ amount: number; reason: string; created_at: string }>; records: Array<{ game_slug: string; best_score: number; best_streak: number; plays: number }> }

export default function Achievements() {
  const q = useQuery({ queryKey: ['gamification'], queryFn: () => api<G>('/gamification') });
  if (q.isLoading) return <PageLoader />;
  const g = q.data!; const lvl = g.level ?? { xp_total: 0, level: 1, streak_days: 0, best_streak: 0 };
  const progress = ((lvl.xp_total - g.currentLevelXp) / Math.max(1, g.nextLevelXp - g.currentLevelXp)) * 100;
  const unlocked = g.achievements.filter((a) => a.unlocked_at).length;
  return <div>
    <PageHeader icon={Trophy} title="Conquistas e níveis" description="XP calculado no servidor a cada atividade: questões, revisões, simulados, foco, jogos e missões." />
    <Card className="mb-6 overflow-hidden"><div className="bg-gradient-to-r from-navy via-petrol to-emerald-800 p-6 text-white">
      <div className="flex flex-wrap items-center gap-6"><div className="flex size-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 text-3xl font-extrabold text-navy shadow-lg">{lvl.level}</div>
        <div className="min-w-0 flex-1"><p className="text-sm text-white/70">Nível atual</p><p className="text-2xl font-extrabold">{num(lvl.xp_total)} XP</p><Progress value={progress} className="mt-2 bg-white/15" barClassName="from-amber-300 to-yellow-500" /><p className="mt-1 text-xs text-white/60">{num(g.nextLevelXp - lvl.xp_total)} XP para o nível {lvl.level + 1}</p></div>
        <div className="text-center"><p className="text-3xl font-extrabold">🔥 {lvl.streak_days}</p><p className="text-xs text-white/60">sequência (recorde {lvl.best_streak})</p></div></div></div></Card>
    <h2 className="mb-3 font-bold">Conquistas ({unlocked}/{g.achievements.length})</h2>
    <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{g.achievements.map((a) => { const Icon = ICONS[a.icon] ?? Award; return <Card key={a.slug} className={cn('p-4', !a.unlocked_at && 'opacity-55 grayscale')}>
      <div className={cn('mb-3 w-fit rounded-xl p-2.5', a.unlocked_at ? 'bg-gradient-to-br from-amber-300 to-yellow-600 text-navy' : 'bg-surface-2 text-muted')}><Icon className="size-5" /></div>
      <p className="font-bold">{a.name}</p><p className="text-xs text-muted">{a.description}</p><div className="mt-2 flex items-center gap-2"><Badge variant="gold">+{a.xp} XP</Badge>{a.unlocked_at && <span className="text-[11px] text-muted">{fmtDate(a.unlocked_at)}</span>}</div></Card>; })}</div>
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5"><p className="mb-3 font-bold">Recordes pessoais na Arena</p>{g.records.length ? g.records.map((r) => <div key={r.game_slug} className="flex justify-between border-b border-border py-2 text-sm last:border-0"><span>{r.game_slug.replace(/-/g, ' ')}</span><span><b>{r.best_score}</b> pts · {r.plays} partidas</span></div>) : <p className="text-sm text-muted">Jogue na Arena para registrar recordes.</p>}</Card>
      <Card className="p-5"><p className="mb-3 font-bold">Histórico de XP</p><div className="max-h-80 overflow-y-auto">{g.history.map((h, i) => <div key={i} className="flex justify-between border-b border-border py-2 text-sm last:border-0"><span>{h.reason}</span><span className="font-semibold text-amber-600">+{h.amount}</span></div>)}</div></Card>
    </div>
  </div>;
}
