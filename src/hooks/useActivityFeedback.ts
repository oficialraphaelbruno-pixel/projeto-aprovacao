import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/components/ui';

export interface ActivityResult { xpTotal: number; level: number; streak: number; completedMissions: Array<{ title: string; xp: number }>; unlocked: Array<{ name: string; xp: number }> }

/** Exibe XP, missões e conquistas retornadas pelo backend e invalida painéis dependentes. */
export function useActivityFeedback() {
  const qc = useQueryClient();
  return (a?: ActivityResult | null, xpGained?: number) => {
    if (!a) return;
    if (xpGained) toast(`+${xpGained} XP`, { tone: 'success', description: `Nível ${a.level} · sequência de ${a.streak} dia(s)` });
    a.completedMissions?.forEach((m) => toast(`Missão concluída: ${m.title}`, { tone: 'gold', description: `+${m.xp} XP` }));
    a.unlocked?.forEach((u) => toast(`🏆 Conquista desbloqueada: ${u.name}`, { tone: 'gold', description: `+${u.xp} XP` }));
    qc.invalidateQueries({ queryKey: ['dashboard'] });
    qc.invalidateQueries({ queryKey: ['gamification'] });
  };
}
