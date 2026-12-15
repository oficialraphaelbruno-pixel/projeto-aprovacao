/** Concurso ativo no cliente: enviado em toda chamada (`x-contest`); o servidor valida e isola os dados por concurso. */
export interface ContestInfo {
  slug: string; name: string; shortName: string; kind: 'bancario' | 'prefeitura' | string; organization: string; position: string; board: string | null; examDate: string | null;
  theme: { headline: string; disclaimer: string; primary: string; accent: string; [k: string]: unknown }; logo: string | null; icon: string | null; info: Record<string, unknown> | null;
}
let active: string | null = null;
try { active = localStorage.getItem('pa-contest'); } catch { /* sem armazenamento local: usa o perfil do servidor */ }
export const getActiveContest = () => active;
export function setActiveContestLocal(slug: string | null) {
  active = slug;
  try { if (slug) localStorage.setItem('pa-contest', slug); else localStorage.removeItem('pa-contest'); } catch { /* preferência apenas visual */ }
  if (slug) document.documentElement.dataset.contest = slug; else delete document.documentElement.dataset.contest;
}
if (active) document.documentElement.dataset.contest = active;

/** Idioma de uma área de idiomas: código BCP-47 (voz/transcrição), código curto (atributo lang) e nome em português. */
export interface LangInfo { code: string; html: string; name: string }
export function langOf(c: ContestInfo | null | undefined): LangInfo {
  const code = String(c?.info?.lang ?? 'en-US');
  return { code, html: code.split('-')[0], name: String(c?.info?.langName ?? c?.shortName?.toLowerCase() ?? 'inglês') };
}
