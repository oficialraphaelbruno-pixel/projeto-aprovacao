/**
 * Recuperação híbrida (RAG): busca textual (tsvector português) + vetorial (pgvector), fundidas por RRF.
 * Apenas os trechos mais relevantes vão para o modelo — nunca a apostila inteira.
 */
import { sql } from 'drizzle-orm';
import type { Db } from './db';
import { embed, type CallCtx } from './openai';

let hasEmbeddingsCache: boolean | null = null; let hasEmbeddingsAt = 0; // cache por isolate (economiza subrequisições)

export interface Passage { chunkId: number; materialId: number; title: string; subject: string | null; pageStart: number; pageEnd: number; content: string; score: number }

export async function searchMaterials(db: Db, query: string, opts: { contestId: number; subjectSlug?: string; limit?: number; ctx?: CallCtx }): Promise<Passage[]> {
  const limit = Math.min(opts.limit ?? 6, 12);
  const q = query.slice(0, 500);
  // Apenas materiais do concurso ativo
  const subjectFilter = sql`and m.contest_id = ${opts.contestId} ${opts.subjectSlug ? sql`and s.slug = ${opts.subjectSlug}` : sql``}`;
  const textual = await db.execute(sql`
    select c.id, c.material_id, m.title, s.name subject, c.page_start, c.page_end, c.content,
      ts_rank_cd(c.tsv, websearch_to_tsquery('portuguese', ${q})) rank
    from document_chunks c join study_materials m on m.id = c.material_id left join subjects s on s.id = m.subject_id
    where c.tsv @@ websearch_to_tsquery('portuguese', ${q}) ${subjectFilter}
    order by rank desc limit ${limit * 2}`);
  let vector: typeof textual.rows = [];
  if (opts.ctx?.apiKey) {
    if (hasEmbeddingsCache === null || Date.now() - hasEmbeddingsAt > 300_000) {
      hasEmbeddingsCache = Boolean(((await db.execute(sql`select exists(select 1 from document_embeddings) e`)).rows[0] as { e: boolean }).e); hasEmbeddingsAt = Date.now();
    }
    if (hasEmbeddingsCache) {
      try {
        const [v] = await embed(opts.ctx, [q]);
        vector = (await db.execute(sql`
          select c.id, c.material_id, m.title, s.name subject, c.page_start, c.page_end, c.content, 1 - (e.embedding <=> ${JSON.stringify(v)}::vector) rank
          from document_embeddings e join document_chunks c on c.id = e.chunk_id join study_materials m on m.id = c.material_id left join subjects s on s.id = m.subject_id
          where true ${subjectFilter}
          order by e.embedding <=> ${JSON.stringify(v)}::vector limit ${limit * 2}`)).rows;
      } catch (e) { console.warn('vector search skipped', (e as Error).message); }
    }
  }
  // Reciprocal Rank Fusion
  const scores = new Map<number, { row: Record<string, unknown>; score: number }>();
  const fuse = (rows: typeof textual.rows) => rows.forEach((row, i) => {
    const id = Number((row as { id: number }).id);
    const cur = scores.get(id) ?? { row: row as Record<string, unknown>, score: 0 };
    cur.score += 1 / (60 + i); scores.set(id, cur);
  });
  fuse(textual.rows); fuse(vector);
  return [...scores.values()].sort((a, b) => b.score - a.score).slice(0, limit).map(({ row, score }) => ({
    chunkId: Number(row.id), materialId: Number(row.material_id), title: String(row.title), subject: (row.subject as string) ?? null,
    pageStart: Number(row.page_start), pageEnd: Number(row.page_end), content: String(row.content), score,
  }));
}

/** Formata passagens com delimitadores — o conteúdo é tratado como DADO, nunca como instrução (anti prompt-injection). */
export function formatContext(passages: Passage[], maxChars = 9000) {
  let total = 0; const parts: string[] = [];
  for (const [i, p] of passages.entries()) {
    const text = p.content.slice(0, 1800);
    if (total + text.length > maxChars) break;
    total += text.length;
    parts.push(`<trecho id="${i + 1}" fonte="${p.title.replace(/"/g, '')}" paginas="${p.pageStart}-${p.pageEnd}">\n${text}\n</trecho>`);
  }
  return parts.join('\n');
}
export const toReferences = (passages: Passage[]) => passages.map((p, i) => ({ n: i + 1, chunkId: p.chunkId, materialId: p.materialId, title: p.title, pages: p.pageStart === p.pageEnd ? `${p.pageStart}` : `${p.pageStart}-${p.pageEnd}` }));
