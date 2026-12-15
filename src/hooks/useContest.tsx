import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, put } from '@/lib/api';
import { type ContestInfo, getActiveContest, setActiveContestLocal, langOf } from '@/lib/contest';
import { setSpeechLang } from '@/lib/speech';
import type { Me } from '@/components/AppLayout';

interface Ctx { contests: ContestInfo[]; active: ContestInfo | null; ready: boolean; needsChoice: boolean; choose: (slug: string) => Promise<void> }
const FLAG = 'pa-choose-contest';
const mustChoose = () => { try { return sessionStorage.getItem(FLAG) === '1'; } catch { return false; } };
/** Chamado após um login bem-sucedido: mostra a tela de escolha do concurso. */
export function requestContestChoice() { try { sessionStorage.setItem(FLAG, '1'); } catch { /* sem sessionStorage: segue o concurso salvo */ } }

const ContestCtx = createContext<Ctx>({ contests: [], active: null, ready: false, needsChoice: false, choose: async () => undefined });

/** Áreas separadas por concurso. Trocar de concurso limpa todo o cache para que nada de uma área apareça na outra. */
export function ContestProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const contests = useQuery({ queryKey: ['contests'], queryFn: () => api<ContestInfo[]>('/contests'), staleTime: Infinity });
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/me'), staleTime: 300_000 });
  const [slug, setSlug] = useState<string | null>(getActiveContest());
  const [pick, setPick] = useState(mustChoose());
  // O servidor é a fonte de verdade (sincroniza computador, notebook e celular)
  useEffect(() => {
    const server = (me.data?.profile as { active_contest?: string | null } | null | undefined)?.active_contest ?? null;
    if (me.isSuccess && server && server !== slug && !mustChoose()) { setActiveContestLocal(server); setSlug(server); qc.removeQueries({ predicate: (q) => !['me', 'contests'].includes(String(q.queryKey[0])) }); }
  }, [me.isSuccess, me.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = useCallback(async (next: string) => {
    await put('/me/contest', { slug: next });
    try { sessionStorage.removeItem(FLAG); } catch { /* ignore */ }
    setPick(false);
    setActiveContestLocal(next); setSlug(next);
    qc.removeQueries({ predicate: (q) => !['contests'].includes(String(q.queryKey[0])) });
    await qc.invalidateQueries({ queryKey: ['me'] });
  }, [qc]);
  const list = contests.data ?? [];
  const serverChoice = (me.data?.profile as { active_contest?: string | null } | null | undefined)?.active_contest ?? null;
  const ready = contests.isSuccess && me.isSuccess;
  const active = list.find((c) => c.slug === slug) ?? null;
  useEffect(() => { if (active?.kind === 'idioma') setSpeechLang(langOf(active).code); }, [active]);
  // Área salva que não está (mais) liberada para a conta → volta à escolha
  const needsChoice = ready && (pick || !active || (!serverChoice && !slug));
  // Conta com uma única área liberada: entra direto, sem tela de escolha
  useEffect(() => { if (ready && list.length === 1 && (needsChoice || !active)) void choose(list[0].slug); }, [ready, list.length, needsChoice]); // eslint-disable-line react-hooks/exhaustive-deps
  return <ContestCtx.Provider value={{ contests: list, active, ready, needsChoice: needsChoice && list.length !== 1, choose }}>{children}</ContestCtx.Provider>;
}
export const useContest = () => useContext(ContestCtx);

/** Idioma da área ativa (voz, transcrição, atributo lang e textos). */
export function useLanguage() { return langOf(useContext(ContestCtx).active); }
