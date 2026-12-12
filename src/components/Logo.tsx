import { useId } from 'react';

import { useContest } from '@/hooks/useContest';

/** Marca do concurso ativo (logo do órgão), exibida apenas dentro da área autenticada. */
export function ContestMark({ className = 'size-9' }: { className?: string }) {
  const { active } = useContest();
  if (!active?.icon) return <AppIcon className={className} />;
  return <img src={active.icon} alt={active.organization} className={`${className} shrink-0 rounded-xl bg-white object-contain`} width={36} height={36} />;
}
/** Compatibilidade: antiga marca do BB agora segue o concurso ativo. */
export const BBMark = ContestMark;

/** Ícone próprio do Projeto Aprovação nas cores do BB (usado no login e no PWA). */
export function AppIcon({ className = 'size-9' }: { className?: string }) {
  const gid = useId().replace(/:/g, '');
  return <svg viewBox="0 0 64 64" className={`${className} shrink-0`} aria-hidden><defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fcfc30" /><stop offset="1" stopColor="#fdfd8a" /></linearGradient></defs>
    <rect width="64" height="64" rx="16" fill="#465eff" /><path d="M14 40 L28 26 L36 34 L50 20" fill="none" stroke={`url(#${gid})`} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><circle cx="50" cy="20" r="5" fill="#fcfc30" /><rect x="14" y="46" width="36" height="4" rx="2" fill="#fcfc30" opacity=".55" /></svg>;
}

export function Logo({ compact, bb }: { compact?: boolean; bb?: boolean }) {
  return <div className="flex items-center gap-2.5">
    {bb ? <ContestMark /> : <AppIcon />}
    {!compact && <div className="leading-tight"><p className="text-[15px] font-extrabold tracking-wide">PROJETO APROVAÇÃO</p><p className="text-[11px] text-white/60">Estude com estratégia. Conquiste seu futuro.</p></div>}
    {compact && <p className="text-sm font-extrabold tracking-wide">PROJETO APROVAÇÃO</p>}
  </div>;
}
