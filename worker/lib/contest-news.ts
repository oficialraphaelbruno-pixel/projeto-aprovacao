/**
 * Atualizações sobre o próprio concurso (edital, retificações, inscrições, provas, resultados).
 * Busca algorítmica (sem IA) em fontes públicas, disparada quando o estudante abre a aba de notícias,
 * com cache no banco para não repetir a busca a cada acesso.
 *  - Página oficial da banca (quando conhecida): cada documento publicado vira uma atualização “oficial”.
 *  - Google Notícias (RSS público): manchetes filtradas por palavras-chave do concurso.
 * Títulos e links são DADOS exibidos ao usuário, nunca instruções.
 */
export interface FoundUpdate { title: string; url: string; source: string; official: boolean; publishedAt: string | null }

interface NewsConfig {
  queries: string[];
  /** a manchete precisa citar o concurso */
  mustMatch: RegExp;
  /** descarta homônimos (outras cidades/estados) */
  exclude?: RegExp;
  official?: { url: string; linkPattern: RegExp; source: string };
}

const EVENT = /concurso|edital|inscri|prova|gabarito|resultado|convoca|nomea|aprovad|vagas?\b|cesgranrio|cotec|fadenor|retifica|cronograma|banca|sele[çc][ãa]o/i;

export const NEWS_CONFIG: Record<string, NewsConfig> = {
  'banco-do-brasil': {
    queries: ['concurso "Banco do Brasil" escriturário', 'concurso Caixa "técnico bancário"', 'concurso "Banco do Brasil" edital Cesgranrio'],
    mustMatch: /banco do brasil|\bBB\b|caixa econ[ôo]mica|concurso (da )?caixa|caixa:|caixa 20\d\d|t[ée]cnico banc[áa]rio/i,
  },
  'prefeitura-santa-luzia': {
    queries: ['concurso "Prefeitura de Santa Luzia" MG', 'concurso "Santa Luzia" MG edital', '"Santa Luzia" COTEC FADENOR concurso'],
    mustMatch: /santa luzia/i,
    exclude: /\b(PB|MA|RO|SE|BA|PA|RN|PI|TO|CE|PE|AL|GO|SP|RJ|ES|PR|SC|RS|MT|MS|AM|AC|AP|RR|DF)\b|para[íi]ba|maranh[ãa]o|rond[ôo]nia|sergipe|bahia|par[áa]\b|piau[íi]|tocantins|d.oeste|itanhy|paru[áa]|do norte/i,
    official: { url: 'https://cotec.fadenor.com.br/informacoes/36/', linkPattern: /\/concursos\/36\/anexos\//, source: 'COTEC/FADENOR (página oficial)' },
  },
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function decodeEntities(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}
const clean = (s: string) => decodeEntities(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

const TAGS = { title: /<title>([\s\S]*?)<\/title>/, link: /<link>([\s\S]*?)<\/link>/, pubDate: /<pubDate>([\s\S]*?)<\/pubDate>/, source: /<source\b[^>]*>([\s\S]*?)<\/source>/ };
const tag = (item: string, t: keyof typeof TAGS) => { const r = item.match(TAGS[t]); return r ? clean(r[1]) : ''; };

/** Faz o parsing do RSS do Google Notícias e aplica os filtros do concurso (título primeiro: barato). */
export function parseNewsRss(xml: string, cfg: NewsConfig, now = Date.now()): FoundUpdate[] {
  const out: FoundUpdate[] = [];
  const maxAge = 400 * 86_400_000;
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const item = m[1];
    const rawTitle = tag(item, 'title');
    if (!rawTitle || !cfg.mustMatch.test(rawTitle) || !EVENT.test(rawTitle) || cfg.exclude?.test(rawTitle)) continue;
    const source = tag(item, 'source');
    const title = source && rawTitle.endsWith(` - ${source}`) ? rawTitle.slice(0, -(source.length + 3)).trim() : rawTitle;
    if (cfg.exclude?.test(title)) continue;
    const url = tag(item, 'link');
    const pub = tag(item, 'pubDate');
    const ts = pub ? Date.parse(pub) : NaN;
    if (!/^https?:\/\//.test(url)) continue;
    if (Number.isFinite(ts) && now - ts > maxAge) continue;
    out.push({ title: title.slice(0, 300), url: url.slice(0, 1000), source: (source || 'Google Notícias').slice(0, 120), official: false, publishedAt: Number.isFinite(ts) ? new Date(ts).toISOString() : null });
  }
  return out;
}

/** Documentos publicados na página oficial do concurso (link + título + data dd/mm/aaaa). */
export function parseOfficialPage(html: string, official: NonNullable<NewsConfig['official']>): FoundUpdate[] {
  const out: FoundUpdate[] = [];
  for (const m of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    if (!official.linkPattern.test(m[1])) continue;
    const text = clean(m[2]);
    const d = text.match(/(\d{2})\/(\d{2})\/(\d{4})\s*$/);
    const title = (d ? text.slice(0, d.index) : text).trim();
    if (!title) continue;
    out.push({ title: title.slice(0, 300), url: new URL(m[1], official.url).toString(), source: official.source, official: true, publishedAt: d ? `${d[3]}-${d[2]}-${d[1]}T12:00:00-03:00` : null });
  }
  return out;
}

/** Windows-1252: faixa 0x80–0x9F (aspas curvas, travessões etc.), que o Latin-1 puro trata como controle. */
const CP1252: Record<number, string> = { 0x80: '€', 0x82: '‚', 0x83: 'ƒ', 0x84: '„', 0x85: '…', 0x86: '†', 0x87: '‡', 0x88: 'ˆ', 0x89: '‰', 0x8a: 'Š', 0x8b: '‹', 0x8c: 'Œ', 0x8e: 'Ž', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—', 0x98: '˜', 0x99: '™', 0x9a: 'š', 0x9b: '›', 0x9c: 'œ', 0x9e: 'ž', 0x9f: 'Ÿ' };

/** Decodifica HTML em UTF-8 ou, se inválido, Windows-1252 (a página da COTEC não declara charset). */
export function decodeHtml(buf: ArrayBuffer): string {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(buf); } catch {
    const b = new Uint8Array(buf); const parts: string[] = [];
    for (let i = 0; i < b.length; i += 8192) parts.push(String.fromCharCode(...b.subarray(i, i + 8192)));
    return parts.join('').replace(/[\x80-\x9f]/g, (ch) => CP1252[ch.charCodeAt(0)] ?? ' ');
  }
}

const UA = { 'user-agent': 'Mozilla/5.0 (compatible; ProjetoAprovacao/1.0; leitor pessoal de notícias)' };

/** Busca todas as fontes do concurso em paralelo; falhas de uma fonte não derrubam as outras. */
export async function fetchContestUpdates(slug: string): Promise<{ items: FoundUpdate[]; failures: number }> {
  const cfg = NEWS_CONFIG[slug];
  if (!cfg) return { items: [], failures: 0 };
  const jobs: Array<Promise<FoundUpdate[]>> = cfg.queries.map(async (q) => {
    const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`, { headers: UA, signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`rss ${r.status}`);
    return parseNewsRss(await r.text(), cfg);
  });
  if (cfg.official) {
    const off = cfg.official;
    jobs.push((async () => {
      const r = await fetch(off.url, { headers: UA, signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw new Error(`oficial ${r.status}`);
      return parseOfficialPage(decodeHtml(await r.arrayBuffer()), off);
    })());
  }
  const settled = await Promise.allSettled(jobs);
  const seen = new Set<string>(); const items: FoundUpdate[] = [];
  let failures = 0;
  for (const s of settled) {
    if (s.status === 'rejected') { failures++; continue; }
    for (const it of s.value) {
      const key = it.official ? it.url : it.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key); items.push(it);
    }
  }
  return { items, failures };
}
