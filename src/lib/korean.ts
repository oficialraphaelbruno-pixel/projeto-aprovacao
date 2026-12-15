/** Utilitários puros do coreano (sem React): os dois sistemas de números e o jogo “Números em Coreano”. */
import { shuffle } from './utils';

const SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const SINO_R = ['', 'il', 'i', 'sam', 'sa', 'o', 'yuk', 'chil', 'pal', 'gu'];
const UNITS: Array<[number, string, string]> = [[10000, '만', 'man'], [1000, '천', 'cheon'], [100, '백', 'baek'], [10, '십', 'sip']];

/** Sino-coreano (0–99.999): 25 → 이십오; 10.000 → 만 (sem 일 antes de 십/백/천/만). */
export function sinoKorean(n: number): { ko: string; rom: string } {
  if (n === 0) return { ko: '영', rom: 'yeong' };
  let ko = ''; const rom: string[] = []; let rest = n;
  for (const [v, k, r] of UNITS) {
    const d = Math.floor(rest / v); rest %= v;
    if (!d) continue;
    ko += (d === 1 ? '' : SINO[d]) + k; rom.push((d === 1 ? '' : SINO_R[d]) + r);
  }
  if (rest) { ko += SINO[rest]; rom.push(SINO_R[rest]); }
  return { ko, rom: rom.join('-') };
}

const N_ONES = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
const N_ONES_R = ['', 'hana', 'dul', 'set', 'net', 'daseot', 'yeoseot', 'ilgop', 'yeodeol', 'ahop'];
const N_TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
const N_TENS_R = ['', 'yeol', 'seumul', 'seoreun', 'maheun', 'swin', 'yesun', 'ilheun', 'yeodeun', 'aheun'];
const COUNTER: Record<string, [string, string]> = { 하나: ['한', 'han'], 둘: ['두', 'du'], 셋: ['세', 'se'], 넷: ['네', 'ne'] };

/** Nativo (1–99). `counter` = forma antes de contador (살, 시, 개, 명): 한, 두, 세, 네, 스무. */
export function nativeKorean(n: number, counter = false): { ko: string; rom: string } {
  const t = Math.floor(n / 10); const o = n % 10;
  if (counter && n === 20) return { ko: '스무', rom: 'seumu' };
  let one = N_ONES[o]; let oneR = N_ONES_R[o];
  if (counter && COUNTER[one]) [one, oneR] = COUNTER[one];
  return { ko: N_TENS[t] + one, rom: [N_TENS_R[t], oneR].filter(Boolean).join('') };
}

type Item = { id: number; prompt: string; answer: string; options: string[]; explanation: string; difficulty: number };
function distinct4(answer: string, gen: () => string): string[] {
  const set = new Set<string>([answer]); let guard = 0;
  while (set.size < 4 && guard++ < 80) set.add(gen());
  return shuffle([...set]);
}
const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

/** Itens gerados na hora: preço (sino), idade (nativo + 살), horas (nativo) e minutos (sino), episódio (sino + 화) e leitura. */
export function makeKoreanNumberItems(count = 10): Item[] {
  const kinds = ['price', 'age', 'hour', 'sino', 'native', 'episode', 'read-sino', 'age'] as const;
  return Array.from({ length: count }, (_, k) => {
    const kind = kinds[k % kinds.length];
    if (kind === 'price') {
      const n = [500, 1000, 1500, 3000, 5000, 8000, 10000, 12000, 25000, 50000][rnd(0, 9)]; const s = sinoKorean(n);
      return { id: 0, prompt: `Como se diz o preço **${n.toLocaleString('pt-BR')} wons**?`, answer: `${s.ko} 원`, options: distinct4(`${s.ko} 원`, () => `${sinoKorean([500, 1000, 1500, 3000, 5000, 8000, 10000, 12000, 25000, 50000][rnd(0, 9)]).ko} 원`), explanation: `${n.toLocaleString('pt-BR')} = ${s.ko} (${s.rom}) 원. Dinheiro usa o sistema sino-coreano.`, difficulty: 2 };
    }
    if (kind === 'age') {
      const n = rnd(1, 49); const s = nativeKorean(n, true);
      return { id: 0, prompt: `Como se diz **${n} anos** de idade?`, answer: `${s.ko} 살`, options: distinct4(`${s.ko} 살`, () => (Math.random() < 0.35 ? `${sinoKorean(n).ko} 살` : `${nativeKorean(Math.max(1, n + rnd(-3, 3)), true).ko} 살`)), explanation: `${n} anos = ${s.ko} (${s.rom}) 살. Idade usa o sistema nativo, na forma de contador.`, difficulty: 2 };
    }
    if (kind === 'hour') {
      const h = rnd(1, 12); const m = [0, 10, 15, 20, 30, 40, 45, 50][rnd(0, 7)]; const hk = nativeKorean(h, true); const mk = sinoKorean(m);
      const ans = `${hk.ko} 시${m ? ` ${mk.ko} 분` : ''}`;
      return { id: 0, prompt: `Que horas são: **${h}:${String(m).padStart(2, '0')}**?`, answer: ans, options: distinct4(ans, () => { const h2 = rnd(1, 12); return Math.random() < 0.4 ? `${sinoKorean(h).ko} 시${m ? ` ${mk.ko} 분` : ''}` : `${nativeKorean(h2, true).ko} 시${m ? ` ${mk.ko} 분` : ''}`; }), explanation: `${ans} (${hk.rom} si${m ? ` ${mk.rom} bun` : ''}). Hora = nativo; minutos = sino-coreano.`, difficulty: 3 };
    }
    if (kind === 'episode') {
      const n = rnd(1, 24); const s = sinoKorean(n);
      return { id: 0, prompt: `Como se lê **${n}화** (episódio ${n})?`, answer: `${s.ko} 화`, options: distinct4(`${s.ko} 화`, () => (Math.random() < 0.35 ? `${nativeKorean(n).ko} 화` : `${sinoKorean(Math.max(1, n + rnd(-3, 3))).ko} 화`)), explanation: `${n}화 = ${s.ko} (${s.rom}) 화. Episódios usam o sistema sino-coreano.`, difficulty: 2 };
    }
    if (kind === 'native') {
      const n = rnd(1, 30); const s = nativeKorean(n);
      return { id: 0, prompt: `Qual é o número **${n}** no sistema NATIVO?`, answer: s.ko, options: distinct4(s.ko, () => (Math.random() < 0.35 ? sinoKorean(n).ko : nativeKorean(Math.max(1, n + rnd(-4, 4))).ko)), explanation: `${n} = ${s.ko} (${s.rom}) no sistema nativo.`, difficulty: 2 };
    }
    if (kind === 'read-sino') {
      const n = rnd(11, 99); const s = sinoKorean(n);
      return { id: 0, prompt: `Que número é **${s.ko}**?`, answer: String(n), options: distinct4(String(n), () => String(Math.max(1, n + [1, -1, 10, -10, 9, -9][rnd(0, 5)]))), explanation: `${s.ko} (${s.rom}) = ${n}.`, difficulty: 1 };
    }
    const n = rnd(1, 99); const s = sinoKorean(n);
    return { id: 0, prompt: `Qual é o número **${n}** no sistema SINO-COREANO?`, answer: s.ko, options: distinct4(s.ko, () => (Math.random() < 0.35 ? nativeKorean(n).ko : sinoKorean(Math.max(1, n + rnd(-5, 5))).ko)), explanation: `${n} = ${s.ko} (${s.rom}) no sistema sino-coreano.`, difficulty: 1 };
  });
}
