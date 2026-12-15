/**
 * Voz e microfone do navegador para a área de idiomas.
 * - Ouvir: Web Speech API (speechSynthesis), gratuita e local — nenhuma chamada paga.
 * - Falar: grava um áudio curto (MediaRecorder) que o servidor transcreve; a nota é calculada aqui, palavra por palavra.
 */
export const ttsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Idioma atual (definido pela área ativa). */
let currentLang = 'en-US';
export const setSpeechLang = (code: string) => { if (code !== currentLang) { currentLang = code; voiceCache.clear(); } };
export const getSpeechLang = () => currentLang;

const voiceCache = new Map<string, SpeechSynthesisVoice | null>();
function voiceFor(lang: string): SpeechSynthesisVoice | null {
  if (voiceCache.has(lang)) return voiceCache.get(lang)!;
  const voices = window.speechSynthesis.getVoices(); const base = lang.split('-')[0];
  const v = voices.find((x) => x.lang === lang && /google|natural|samantha|aria|jenny|sun-hi|yuna|heami/i.test(x.name)) ?? voices.find((x) => x.lang === lang) ?? voices.find((x) => x.lang.replace('_', '-').startsWith(base)) ?? null;
  if (voices.length) voiceCache.set(lang, v);
  return v;
}
if (ttsSupported()) window.speechSynthesis.onvoiceschanged = () => { voiceCache.clear(); };
/** Há voz instalada para o idioma? (no Windows/Android pode faltar o pacote de voz do coreano, por exemplo) */
export const hasVoiceFor = (lang = currentLang) => ttsSupported() && Boolean(voiceFor(lang));

export function speak(text: string, opts: { rate?: number; lang?: string } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!ttsSupported()) return resolve();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const lang = opts.lang ?? currentLang;
    u.lang = lang; u.rate = opts.rate ?? 0.9;
    const v = voiceFor(lang); if (v) u.voice = v;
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

export { normalizeWords, compareWords } from './english';
