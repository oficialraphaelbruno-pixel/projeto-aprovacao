import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, Plus, Trash2, Wallet } from 'lucide-react';
import { api, del } from '@/lib/api';
import { Card, PageHeader, Button, Progress } from '@/components/ui';
import { ChatThread, useChat } from '@/components/Chat';
import { brl, cn, fmtDate } from '@/lib/utils';

function Thread({ id }: { id: string | null }) { const chat = useChat(id); return <ChatThread chat={chat} />; }

export default function Mentor() {
  const qc = useQueryClient(); const [active, setActive] = useState<string | null>(null); const [key, setKey] = useState(0);
  const convs = useQuery({ queryKey: ['conversations'], queryFn: () => api<Array<{ id: string; title: string; updated_at: string }>>('/ai/conversations') });
  const budget = useQuery({ queryKey: ['ai-budget'], queryFn: () => api<{ budgetBrl: number; spentBrl: number; pct: number; configured: boolean; aiEnabled: boolean }>('/ai/budget') });
  const rm = useMutation({ mutationFn: (id: string) => del(`/ai/conversations/${id}`), onSuccess: () => { qc.invalidateQueries({ queryKey: ['conversations'] }); setActive(null); setKey((k) => k + 1); } });
  return <div>
    <PageHeader icon={Bot} title="Mentor IA" description="Professor particular com acesso às suas apostilas, ao seu histórico e às ferramentas da plataforma." />
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <div className="space-y-3">
        <Button className="w-full" variant="accent" onClick={() => { setActive(null); setKey((k) => k + 1); }}><Plus />Nova conversa</Button>
        <Card className="max-h-[50vh] overflow-y-auto p-2">{convs.data?.length ? convs.data.map((c) => <div key={c.id} className={cn('group flex items-center gap-1 rounded-lg px-2 py-2 text-sm hover:bg-surface-2', active === c.id && 'bg-surface-2')}>
          <button className="min-w-0 flex-1 text-left" onClick={() => { setActive(c.id); setKey((k) => k + 1); }}><p className="truncate font-medium">{c.title}</p><p className="text-[11px] text-muted">{fmtDate(c.updated_at)}</p></button>
          <button className="opacity-0 group-hover:opacity-100 text-muted hover:text-danger" onClick={() => rm.mutate(c.id)} aria-label="Excluir conversa"><Trash2 className="size-3.5" /></button></div>) : <p className="p-2 text-sm text-muted">Sem conversas.</p>}</Card>
        {budget.data && <Card className="p-4 text-sm"><p className="mb-2 flex items-center gap-1.5 font-semibold"><Wallet className="size-4" />Orçamento de IA do mês</p>
          <Progress value={budget.data.pct * 100} barClassName={budget.data.pct > 0.85 ? 'from-red-500 to-orange-500' : undefined} />
          <p className="mt-1.5 text-xs text-muted">{brl(budget.data.spentBrl)} de {brl(budget.data.budgetBrl)}{!budget.data.configured && ' · chave da OpenAI não configurada'}{!budget.data.aiEnabled && ' · IA desativada'}</p></Card>}
      </div>
      <Card className="flex h-[calc(100dvh-14rem)] min-h-[480px] flex-col p-3 sm:p-4"><Thread key={key} id={active} /></Card>
    </div>
  </div>;
}
