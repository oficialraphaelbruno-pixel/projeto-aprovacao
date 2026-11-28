import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export const cn = (...v: ClassValue[]) => twMerge(clsx(v));
export const pct = (n: number | null | undefined, digits = 0) => (n == null || Number.isNaN(n) ? '—' : `${(n * 100).toFixed(digits)}%`);
export const brl = (n: number | string | null | undefined, digits = 2) => Number(n ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: digits, maximumFractionDigits: digits });
export const num = (n: number | string | null | undefined) => Number(n ?? 0).toLocaleString('pt-BR');
export const fmtDate = (d: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short' }) => (d ? new Date(d).toLocaleDateString('pt-BR', opts) : '—');
export const fmtDateTime = (d: string | Date | null | undefined) => (d ? new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
export function fmtInterval(ms: number) {
  const m = ms / 60000;
  if (m < 60) return `${Math.max(1, Math.round(m))} min`;
  const h = m / 60; if (h < 24) return `${Math.round(h)} h`;
  const d = h / 24; if (d < 30) return `${Math.round(d)} d`;
  const mo = d / 30; return mo < 12 ? `${mo.toFixed(1)} m` : `${(mo / 12).toFixed(1)} a`;
}
export const daysUntil = (iso?: string | null) => (iso ? Math.ceil((new Date(`${iso.slice(0, 10)}T12:00:00`).getTime() - Date.now()) / 86_400_000) : null);
export function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export async function sha256Hex(buf: ArrayBuffer) { const d = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
