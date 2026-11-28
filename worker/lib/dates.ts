/** Datas no fuso de Brasília (America/Sao_Paulo) para metas diárias, sequências e estatísticas. */
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
export const todayBR = (d = new Date()) => fmt.format(d); // YYYY-MM-DD
export const monthBR = (d = new Date()) => todayBR(d).slice(0, 7);
export function weekStartBR(d = new Date()) {
  const [y, m, day] = todayBR(d).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  const dow = (dt.getUTCDay() + 6) % 7; // segunda = 0
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
}
export function addDays(iso: string, n: number) { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
