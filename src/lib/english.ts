/** Utilitários puros da área de inglês (sem React), testáveis. */
import { shuffle } from './utils';

/* ───────── Números em Inglês (procedural) ───────── */
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** Número por extenso em inglês (até 999.999), no padrão britânico com “and” após as centenas. */
export function numberToWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${numberToWords(n % 100)}` : ''}`;
  const th = Math.floor(n / 1000); const rest = n % 1000;
  return `${numberToWords(th)} thousand${rest ? (rest < 100 ? ` and ${numberToWords(rest)}` : ` ${numberToWords(rest)}`) : ''}`;
}
export function makeNumberItems(count = 10) {
  const pick = () => { const r = Math.random(); return r < 0.3 ? Math.floor(Math.random() * 20) : r < 0.65 ? 20 + Math.floor(Math.random() * 80) : r < 0.9 ? 100 + Math.floor(Math.random() * 900) : 1000 + Math.floor(Math.random() * 9000); };
  const tweak = (n: number) => { const opts = [n + 1, n - 1, n + 10, n - 10, n > 12 && n < 20 ? n + 10 : n * 10, n % 10 === 4 ? n : n + 2].filter((x) => x >= 0 && x !== n && x < 100000); return opts[Math.floor(Math.random() * opts.length)] ?? n + 3; };
  return Array.from({ length: count }, (_, k) => {
    const n = pick(); const w = numberToWords(n);
    const wrongNums = new Set<number>(); let guard = 0;
    while (wrongNums.size < 3 && guard++ < 50) { const x = tweak(n); if (x !== n) wrongNums.add(x); }
    for (let d = 3; wrongNums.size < 3; d++) wrongNums.add(n + d);
    const tip = /forty/.test(w) ? ' — atenção: forty não tem “u”.' : '';
    if (k % 2 === 0) return { id: 0, prompt: `Como se escreve **${n.toLocaleString('en-US')}** em inglês?`, answer: w, options: shuffle([w, ...[...wrongNums].map(numberToWords)]), explanation: `${n.toLocaleString('en-US')} = ${w}${tip}`, difficulty: 1 };
    return { id: 0, prompt: `Qual número é **${w}**?`, answer: n.toLocaleString('en-US'), options: shuffle([n, ...wrongNums].map((x) => x.toLocaleString('en-US'))), explanation: `${w} = ${n.toLocaleString('pt-BR')}`, difficulty: 1 };
  });
}
