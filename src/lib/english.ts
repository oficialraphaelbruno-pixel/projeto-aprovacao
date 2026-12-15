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
const ORD_IRREG: Record<number, string> = { 1: 'first', 2: 'second', 3: 'third', 5: 'fifth', 8: 'eighth', 9: 'ninth', 12: 'twelfth' };
/** Ordinal por extenso (1–99): first, second, twenty-first, ninetieth… */
export function ordinalWords(n: number): string {
  if (ORD_IRREG[n]) return ORD_IRREG[n];
  if (n < 20) return `${ONES[n]}th`;
  if (n % 10 === 0) return `${TENS[n / 10].slice(0, -1)}ieth`;
  return `${TENS[Math.floor(n / 10)]}-${ordinalWords(n % 10)}`;
}
/** Abreviação: 1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st… */
export const ordinalShort = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
/** Ano por extenso (1900–2099), no padrão mais comum: 1998 nineteen ninety-eight; 2005 two thousand and five; 2026 twenty twenty-six. */
export function yearWords(y: number): string {
  const hi = Math.floor(y / 100); const lo = y % 100;
  if (y >= 2000 && y < 2010) return y === 2000 ? 'two thousand' : `two thousand and ${ONES[lo]}`;
  if (lo === 0) return `${numberToWords(hi)} hundred`;
  return `${numberToWords(hi)} ${lo < 10 ? `oh-${ONES[lo]}` : numberToWords(lo)}`;
}
/** Placar no inglês britânico: 2-0 two-nil, 1-1 one all, 0-0 nil-nil. */
export function scoreUK(a: number, b: number): string {
  const w = (x: number) => (x === 0 ? 'nil' : numberToWords(x));
  if (a === b) return a === 0 ? 'nil-nil' : `${numberToWords(a)} all`;
  return `${w(a)}-${w(b)}`;
}

type NumItem = { id: number; prompt: string; answer: string; options: string[]; explanation: string; difficulty: number };
function distinct4(answer: string, gen: () => string): string[] {
  const set = new Set<string>([answer]); let guard = 0;
  while (set.size < 4 && guard++ < 80) set.add(gen());
  return shuffle([...set]);
}
/** Itens gerados na hora: números, ordinais (posições/datas), anos e placares de futebol. */
export function makeNumberItems(count = 10): NumItem[] {
  const pick = () => { const r = Math.random(); return r < 0.3 ? Math.floor(Math.random() * 20) : r < 0.65 ? 20 + Math.floor(Math.random() * 80) : r < 0.9 ? 100 + Math.floor(Math.random() * 900) : 1000 + Math.floor(Math.random() * 9000); };
  const tweak = (n: number) => { const opts = [n + 1, n - 1, n + 10, n - 10, n > 12 && n < 20 ? n + 10 : n * 10, n + 2].filter((x) => x >= 0 && x !== n && x < 100000); return opts[Math.floor(Math.random() * opts.length)] ?? n + 3; };
  const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
  const kinds = ['cardinal', 'cardinal-rev', 'ordinal', 'year', 'score', 'cardinal', 'ordinal-rev', 'score'] as const;
  return Array.from({ length: count }, (_, k) => {
    const kind = kinds[k % kinds.length];
    if (kind === 'ordinal' || kind === 'ordinal-rev') {
      const n = rnd(1, 31); const w = ordinalWords(n);
      if (kind === 'ordinal') return { id: 0, prompt: `Como se escreve o ordinal **${ordinalShort(n)}** (posição/data)?`, answer: w, options: distinct4(w, () => ordinalWords(Math.max(1, Math.min(99, n + rnd(-3, 3) || 1)))), explanation: `${ordinalShort(n)} = ${w}. Ex.: “We finished in ${w} place.”`, difficulty: 2 };
      return { id: 0, prompt: `Qual posição é **${w}**?`, answer: ordinalShort(n), options: distinct4(ordinalShort(n), () => ordinalShort(Math.max(1, n + rnd(-4, 4)))), explanation: `${w} = ${ordinalShort(n)} (${n}º)`, difficulty: 2 };
    }
    if (kind === 'year') {
      const y = Math.random() < 0.5 ? rnd(1950, 1999) : rnd(2000, 2035); const w = yearWords(y);
      return { id: 0, prompt: `Como se lê o ano **${y}**?`, answer: w, options: distinct4(w, () => yearWords(Math.min(2099, Math.max(1900, y + [1, -1, 10, -10, 100, -100][rnd(0, 5)])))), explanation: `${y} = ${w}. Anos são lidos em pares (${y >= 2000 && y < 2010 ? 'exceto 2000–2009' : 'ex.: 19 / 98'}).`, difficulty: 2 };
    }
    if (kind === 'score') {
      const a = rnd(0, 4); const b = rnd(0, 3); const w = scoreUK(a, b);
      return { id: 0, prompt: `⚽ Como um narrador britânico lê o placar **${a}-${b}**?`, answer: w, options: distinct4(w, () => scoreUK(rnd(0, 4), rnd(0, 3))), explanation: `${a}-${b} = ${w}. ${a === b ? 'Empate = a draw.' : ''} Nos EUA: ${a} to ${b === 0 ? 'nothing' : numberToWords(b)}.`.replace(`${a} to`, `${numberToWords(a)} to`), difficulty: 1 };
    }
    const n = pick(); const w = numberToWords(n);
    const wrongNums = new Set<number>(); let guard = 0;
    while (wrongNums.size < 3 && guard++ < 50) { const x = tweak(n); if (x !== n) wrongNums.add(x); }
    for (let d = 3; wrongNums.size < 3; d++) wrongNums.add(n + d);
    const tip = /forty/.test(w) ? ' — atenção: forty não tem “u”.' : '';
    if (kind === 'cardinal') return { id: 0, prompt: `Como se escreve **${n.toLocaleString('en-US')}** em inglês?`, answer: w, options: shuffle([w, ...[...wrongNums].map(numberToWords)]), explanation: `${n.toLocaleString('en-US')} = ${w}${tip}`, difficulty: 1 };
    return { id: 0, prompt: `Qual número é **${w}**?`, answer: n.toLocaleString('en-US'), options: shuffle([n, ...wrongNums].map((x) => x.toLocaleString('en-US'))), explanation: `${w} = ${n.toLocaleString('pt-BR')}`, difficulty: 1 };
  });
}

/* ───────── Comparação algorítmica (sem IA) ───────── */
const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "we're": 'we are', "they're": 'they are',
  "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not',
  "can't": 'can not', cannot: 'can not', "won't": 'will not', "i'll": 'i will', "you'll": 'you will', "we'll": 'we will', "let's": 'let us', "i'd": 'i would', "what's": 'what is', "that's": 'that is', "there's": 'there is',
};
const NUM: Record<string, string> = { '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten', '30': 'thirty' };
/** Normaliza para comparar: minúsculas, sem pontuação, contrações expandidas, números simples por extenso. */
export function normalizeWords(s: string): string[] {
  return s.toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').split(/\s+/).filter(Boolean)
    // Coreano: compara sílaba por sílaba (a transcrição varia muito o espaçamento entre palavras)
    .flatMap((w) => (/\p{Script=Hangul}/u.test(w) ? [...w.replace(/'/g, '')] : (CONTRACTIONS[w] ?? NUM[w] ?? w.replace(/'/g, '')).split(' ')));
}

/** Alinhamento por LCS: marca quais palavras da frase-alvo foram ditas/escritas. */
export function compareWords(target: string, said: string): { words: Array<{ word: string; ok: boolean }>; score: number } {
  const display = target.split(/\s+/).filter(Boolean);
  const t = normalizeWords(target); const s = normalizeWords(said);
  const dp = Array.from({ length: t.length + 1 }, () => new Array<number>(s.length + 1).fill(0));
  for (let i = t.length - 1; i >= 0; i--) for (let j = s.length - 1; j >= 0; j--) dp[i][j] = t[i] === s[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const okNorm = new Array<boolean>(t.length).fill(false);
  for (let i = 0, j = 0; i < t.length && j < s.length;) { if (t[i] === s[j]) { okNorm[i] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
  const extra = Math.max(0, s.length - dp[0][0]);
  const score = t.length ? Math.max(0, (dp[0][0] - extra * 0.5) / t.length) : 0;
  // projeta o acerto das palavras normalizadas nas palavras exibidas (contrações contam como 1)
  let k = 0;
  const words = display.map((w) => { const n = normalizeWords(w).length; if (!n) return { word: w, ok: true }; const ok = okNorm.slice(k, k + n).every(Boolean); k += n; return { word: w, ok }; });
  return { words, score: Math.round(score * 100) / 100 };
}
