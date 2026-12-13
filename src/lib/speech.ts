/**
 * Voz e microfone do navegador para a área de idiomas.
 * - Ouvir: Web Speech API (speechSynthesis), gratuita e local — nenhuma chamada paga.
 * - Falar: grava um áudio curto (MediaRecorder) que o servidor transcreve; a nota é calculada aqui, palavra por palavra.
 */
export const ttsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

let voiceCache: SpeechSynthesisVoice | null = null;
function englishVoice(): SpeechSynthesisVoice | null {
  if (voiceCache) return voiceCache;
  const voices = window.speechSynthesis.getVoices();
  voiceCache = voices.find((v) => v.lang === 'en-US' && /google|natural|samantha|aria|jenny/i.test(v.name)) ?? voices.find((v) => v.lang === 'en-US') ?? voices.find((v) => v.lang.startsWith('en')) ?? null;
  return voiceCache;
}
if (ttsSupported()) window.speechSynthesis.onvoiceschanged = () => { voiceCache = null; };

export function speak(text: string, opts: { rate?: number; lang?: string } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!ttsSupported()) return resolve();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = opts.lang ?? 'en-US'; u.rate = opts.rate ?? 0.9;
    const v = englishVoice(); if (v) u.voice = v;
    u.onend = () => resolve(); u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export const recordingSupported = () => typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

/** Grava até `maxMs`; `stop()` encerra antes. Retorna o áudio e a duração. */
export async function startRecording(maxMs = 15000): Promise<{ stop: () => void; done: Promise<{ blob: Blob; seconds: number }> }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => MediaRecorder.isTypeSupported?.(m)) ?? '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
  const chunks: Blob[] = []; const t0 = Date.now();
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise<{ blob: Blob; seconds: number }>((resolve) => {
    rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); resolve({ blob: new Blob(chunks, { type: rec.mimeType || 'audio/webm' }), seconds: (Date.now() - t0) / 1000 }); };
  });
  rec.start();
  const timer = setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, maxMs);
  return { stop: () => { clearTimeout(timer); if (rec.state !== 'inactive') rec.stop(); }, done };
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
  return s.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean)
    .flatMap((w) => (CONTRACTIONS[w] ?? NUM[w] ?? w.replace(/'/g, '')).split(' '));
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
