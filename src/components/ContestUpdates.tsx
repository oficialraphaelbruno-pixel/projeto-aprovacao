import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, ExternalLink, FileText, RefreshCw, ShieldCheck, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Badge, Button, Skeleton } from '@/components/ui';
import { fmtDate, fmtDateTime } from '@/lib/utils';
import { useContest } from '@/hooks/useContest';

export interface ContestUpdate { id: number; title: string; url: string; source: string | null; official: boolean; published_at: string | null; created_at: string; is_new: boolean }
export interface ContestUpdatesResp { supported: boolean; checkedAt: string | null; fetched: boolean; failures: number; items: ContestUpdate[] }

/** Busca as novidades do concurso ativo (o servidor só vai às fontes no máximo a cada 30 min). */
export function useContestUpdates() {
  return useQuery({ queryKey: ['contest-updates'], queryFn: () => api<ContestUpdatesResp>('/contest-updates'), staleTime: 5 * 60_000 });
}

const dateOf = (u: ContestUpdate) => fmtDate(u.published_at ?? u.created_at, { day: '2-digit', month: 'short', year: 'numeric' });

function Item({ u }: { u: ContestUpdate }) {
  return <li>
    <a href={u.url} target="_blank" rel="noopener noreferrer nofollow" className="group flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-surface-2">
      {u.official ? <FileText className="mt-0.5 size-4 shrink-0 text-primary" /> : <ExternalLink className="mt-0.5 size-4 shrink-0 text-muted" />}
      <span className="min-w-0 flex-1">
        <span className="font-semibold group-hover:underline">{u.title}</span>
        {u.is_new && <Badge variant="success" className="ml-2 align-middle">Novo</Badge>}
        <span className="mt-0.5 block text-xs text-muted">{u.source ?? 'Fonte'} · {dateOf(u)}</span>
      </span>
    </a>
  </li>;
}

/** Seção completa da aba Atualidades. */
export function ContestUpdatesSection() {
  const { active } = useContest(); const qc = useQueryClient();
  const q = useContestUpdates();
  const [refreshing, setRefreshing] = useState(false);
  const [more, setMore] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    try { qc.setQueryData(['contest-updates'], await api<ContestUpdatesResp>('/contest-updates?refresh=1')); } finally { setRefreshing(false); }
  };
  const d = q.data;
  if (d && !d.supported) return null;
  const official = d?.items.filter((i) => i.official) ?? [];
  const press = d?.items.filter((i) => !i.official) ?? [];
  const pressShown = more ? press : press.slice(0, 8);
  const news = d?.items.filter((i) => i.is_new).length ?? 0;
  return <Card className="mb-6 overflow-hidden">
    <div className="flex flex-wrap items-center gap-3 border-b border-border bg-primary/5 px-5 py-4">
      <BellRing className="size-5 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">Novidades do concurso · {active?.kind === 'bancario' ? 'Banco do Brasil e Caixa' : active?.organization ?? ''}</p>
        <p className="text-xs text-muted">Busca automática ao abrir o painel: página oficial da banca e manchetes da imprensa sobre edital, inscrições, provas e resultados.{d?.checkedAt ? ` Última verificação: ${fmtDateTime(d.checkedAt)}.` : ''}</p>
      </div>
      {news > 0 && <Badge variant="success">{news} {news === 1 ? 'novidade' : 'novidades'}</Badge>}
      <Button size="sm" variant="outline" loading={refreshing} onClick={refresh}><RefreshCw />Verificar agora</Button>
    </div>
    <div className="p-3 sm:p-4">
      {q.isLoading ? <div className="space-y-2 p-2"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-5 w-1/2" /><Skeleton className="h-5 w-3/5" /><p className="pt-1 text-xs text-muted">Procurando novidades…</p></div>
        : q.error ? <p className="p-3 text-sm text-muted">Não foi possível buscar as novidades agora. Tente “Verificar agora” em instantes.</p>
        : !d?.items.length ? <p className="p-3 text-sm text-muted">{d?.failures ? 'As fontes não responderam desta vez. Tente novamente em instantes.' : 'Nenhuma notícia sobre este concurso encontrada nas fontes até agora.'}</p>
        : <div className="grid gap-4 lg:grid-cols-2">
          {official.length > 0 && <div>
            <p className="mb-1 flex items-center gap-1.5 px-3 text-xs font-bold uppercase tracking-wider text-primary"><ShieldCheck className="size-3.5" />Documentos oficiais da banca</p>
            <ul>{official.map((u) => <Item key={u.id} u={u} />)}</ul>
          </div>}
          <div className={official.length ? '' : 'lg:col-span-2'}>
            <p className="mb-1 px-3 text-xs font-bold uppercase tracking-wider text-muted">Na imprensa</p>
            {press.length ? <ul>{pressShown.map((u) => <Item key={u.id} u={u} />)}</ul> : <p className="px-3 text-sm text-muted">Nenhuma manchete recente.</p>}
            {press.length > 8 && <Button size="sm" variant="ghost" className="mt-1" onClick={() => setMore((m) => !m)}>{more ? 'Mostrar menos' : `Ver todas (${press.length})`}</Button>}
          </div>
        </div>}
      {d?.failures ? <p className="px-3 pt-2 text-xs text-muted">Algumas fontes não responderam nesta verificação.</p> : null}
    </div>
  </Card>;
}

/** Aviso compacto no painel inicial quando há novidades recentes. */
export function ContestUpdatesBanner() {
  const q = useContestUpdates();
  const items = q.data?.items ?? [];
  const fresh = items.filter((i) => i.is_new);
  if (!fresh.length) return null;
  const top = fresh[0];
  return <Link to="/atualidades" className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 hover:bg-primary/10">
    <BellRing className="size-5 shrink-0 text-primary" />
    <span className="min-w-0 flex-1 text-sm"><span className="font-bold">{fresh.length} {fresh.length === 1 ? 'novidade' : 'novidades'} sobre o concurso</span><span className="block truncate text-muted">{top.official ? 'Oficial: ' : ''}{top.title}</span></span>
    <ChevronRight className="size-4 text-muted" />
  </Link>;
}
