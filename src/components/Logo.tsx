import { useId } from 'react';
export function Logo({ compact }: { compact?: boolean }) {
  const gid = useId().replace(/:/g, '');
  return <div className="flex items-center gap-2.5">
    <svg viewBox="0 0 64 64" className="size-9 shrink-0" aria-hidden><defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#10b981" /><stop offset="1" stopColor="#14b8a6" /></linearGradient></defs>
      <rect width="64" height="64" rx="16" fill="#0f3a4a" /><path d="M14 40 L28 26 L36 34 L50 20" fill="none" stroke={`url(#${gid})`} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><circle cx="50" cy="20" r="5" fill="#d4af37" /><rect x="14" y="46" width="36" height="4" rx="2" fill="#10b981" opacity=".5" /></svg>
    {!compact && <div className="leading-tight"><p className="text-[15px] font-extrabold tracking-wide">PROJETO APROVAÇÃO</p><p className="text-[11px] text-white/50">Estude com estratégia. Conquiste seu futuro.</p></div>}
    {compact && <p className="text-sm font-extrabold tracking-wide">PROJETO APROVAÇÃO</p>}
  </div>;
}
