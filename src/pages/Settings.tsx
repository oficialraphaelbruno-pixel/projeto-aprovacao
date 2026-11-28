import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Settings as Cog, Save, KeyRound, Download } from 'lucide-react';
import { put } from '@/lib/api';
import { changePassword, getToken } from '@/lib/auth';
import { Card, PageHeader, Button, Input, Field, Select, toast } from '@/components/ui';
import { useMe } from '@/components/AppLayout';
import { useTheme, type Theme } from '@/hooks/useTheme';

export default function Settings() {
  const me = useMe(); const qc = useQueryClient(); const { theme, setTheme } = useTheme();
  const p = me.data?.profile as Record<string, unknown> | null | undefined;
  const [f, setF] = useState({ displayName: '', examDate: '', dailyMinutes: 120, pomodoroFocus: 25, pomodoroBreak: 5, dailyNewCards: 20, desiredRetention: 0.9 });
  useEffect(() => { if (p) setF({ displayName: String(p.display_name ?? ''), examDate: p.exam_date ? String(p.exam_date).slice(0, 10) : '', dailyMinutes: Number(p.daily_minutes ?? 120), pomodoroFocus: Number(p.pomodoro_focus ?? 25), pomodoroBreak: Number(p.pomodoro_break ?? 5), dailyNewCards: Number(p.daily_new_cards ?? 20), desiredRetention: Number(p.desired_retention ?? 0.9) }); }, [p]);
  const save = useMutation({ mutationFn: () => put('/me', { ...f, displayName: f.displayName || null, examDate: f.examDate || null, theme }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['me'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); toast('Configurações salvas', { tone: 'success' }); }, onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  const [pw, setPw] = useState({ current: '', next: '' });
  const changePw = useMutation({ mutationFn: () => changePassword(pw.current, pw.next), onSuccess: () => { setPw({ current: '', next: '' }); toast('Senha alterada. Outras sessões foram encerradas.', { tone: 'success' }); }, onError: (e) => toast((e as Error).message, { tone: 'error' }) });
  const exportData = async () => { const t = await getToken(); const r = await fetch('/api/admin/export', { headers: { authorization: `Bearer ${t}` } }); if (!r.ok) return toast('Exportação disponível apenas para administradores', { tone: 'error' }); const blob = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `projeto-aprovacao-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); };
  return <div className="max-w-3xl">
    <PageHeader icon={Cog} title="Configurações" description={me.data?.user.email} />
    <Card className="mb-6 p-5 space-y-4"><p className="font-bold">Perfil e rotina</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Como quer ser chamado(a)"><Input value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} /></Field>
        <Field label="Data prevista da prova"><Input type="date" value={f.examDate} onChange={(e) => setF({ ...f, examDate: e.target.value })} /></Field>
        <Field label="Meta diária (minutos)"><Input type="number" min={10} max={900} value={f.dailyMinutes} onChange={(e) => setF({ ...f, dailyMinutes: Number(e.target.value) })} /></Field>
        <Field label="Tema"><Select value={theme} onChange={(e) => setTheme(e.target.value as Theme)}><option value="system">Automático</option><option value="light">Claro</option><option value="dark">Escuro</option></Select></Field>
        <Field label="Pomodoro: foco (min)"><Input type="number" min={5} max={120} value={f.pomodoroFocus} onChange={(e) => setF({ ...f, pomodoroFocus: Number(e.target.value) })} /></Field>
        <Field label="Pomodoro: pausa (min)"><Input type="number" min={1} max={60} value={f.pomodoroBreak} onChange={(e) => setF({ ...f, pomodoroBreak: Number(e.target.value) })} /></Field>
        <Field label="Novos flashcards por dia"><Input type="number" min={0} max={200} value={f.dailyNewCards} onChange={(e) => setF({ ...f, dailyNewCards: Number(e.target.value) })} /></Field>
        <Field label="Retenção desejada (FSRS)" hint="0,90 = equilíbrio; maior = mais revisões"><Input type="number" step={0.01} min={0.7} max={0.97} value={f.desiredRetention} onChange={(e) => setF({ ...f, desiredRetention: Number(e.target.value) })} /></Field>
      </div>
      <Button onClick={() => save.mutate()} loading={save.isPending}><Save />Salvar</Button></Card>
    <Card className="mb-6 p-5 space-y-3"><p className="flex items-center gap-2 font-bold"><KeyRound className="size-4" />Alterar senha</p>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Senha atual"><Input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
        <Field label="Nova senha" hint="Mínimo de 10 caracteres"><Input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field></div>
      <Button variant="outline" disabled={!pw.current || pw.next.length < 10} loading={changePw.isPending} onClick={() => changePw.mutate()}>Alterar senha</Button></Card>
    <Card className="p-5"><p className="mb-2 flex items-center gap-2 font-bold"><Download className="size-4" />Backup e exportação</p><p className="mb-3 text-sm text-muted">Baixe todos os seus dados educacionais (progresso, revisões, simulados, flashcards, notas) em JSON.</p><Button variant="outline" onClick={exportData}><Download />Exportar meus dados</Button></Card>
  </div>;
}
