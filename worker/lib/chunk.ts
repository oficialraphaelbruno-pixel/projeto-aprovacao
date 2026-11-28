/**
 * Segmentação de texto em trechos (~ 700 tokens com sobreposição), respeitando parágrafos.
 * Compartilhado entre o Worker (uploads pela interface) e o importador local (scripts/import-pdfs.ts).
 */
export interface PageText { n: number; text: string }
export interface Chunk { pageStart: number; pageEnd: number; content: string; tokenCount: number }

export const approxTokens = (s: string) => Math.ceil(s.length / 4);

export function cleanText(s: string) {
  return s.replace(/\u0000/g, '').replace(/[ \t]+/g, ' ').replace(/-\n(?=[a-zà-ú])/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

export function chunkPages(pages: PageText[], targetTokens = 700, overlapTokens = 80): Chunk[] {
  const chunks: Chunk[] = [];
  let buf: string[] = []; let bufTokens = 0; let start = pages[0]?.n ?? 1; let end = start;
  const flush = () => {
    const content = buf.join('\n\n').trim();
    if (content.length > 40) chunks.push({ pageStart: start, pageEnd: end, content, tokenCount: approxTokens(content) });
    // sobreposição: mantém o final do trecho anterior
    const tail: string[] = []; let t = 0;
    for (let i = buf.length - 1; i >= 0 && t < overlapTokens; i--) { tail.unshift(buf[i]); t += approxTokens(buf[i]); }
    buf = t < targetTokens / 2 ? tail : []; bufTokens = buf.reduce((a, p) => a + approxTokens(p), 0); start = end;
  };
  for (const page of pages) {
    const paras = cleanText(page.text).split(/\n\s*\n|(?<=[.:;])\n/).map((p) => p.replace(/\n/g, ' ').trim()).filter(Boolean);
    for (const para of paras) {
      const pieces = approxTokens(para) > targetTokens ? para.match(new RegExp(`.{1,${targetTokens * 4}}(\\s|$)`, 'g')) ?? [para] : [para];
      for (const piece of pieces) {
        if (bufTokens + approxTokens(piece) > targetTokens && buf.length) flush();
        if (!buf.length) start = page.n;
        buf.push(piece.trim()); bufTokens += approxTokens(piece); end = page.n;
      }
    }
  }
  if (buf.length) { const content = buf.join('\n\n').trim(); if (content.length > 40) chunks.push({ pageStart: start, pageEnd: end, content, tokenCount: approxTokens(content) }); }
  return chunks;
}
