/**
 * Importador LOCAL de PDFs (processamento pesado fora do Cloudflare Worker).
 * Uso: npm run import:pdfs -- "<pasta ou arquivo.pdf>" [--concurso banco-do-brasil|prefeitura-santa-luzia] [--ocr] [--force]
 *
 * Pipeline: identificação → SHA-256 → deduplicação → extração por página (pdf.js) → OCR opcional (tesseract CLI)
 *           → classificação por disciplina → segmentação → gravação no Neon (páginas + trechos) → job de embeddings.
 * Checkpoint: retoma da última página gravada; reexecutar é seguro (idempotente).
 * Os PDFs NÃO são enviados ao GitHub nem armazenados no PostgreSQL.
 */
import 'dotenv/config';
import { createHash } from 'node:crypto';
import { readFile, readdir, stat, mkdtemp, rm } from 'node:fs/promises';
import { join, basename, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { getScriptSql } from './lib/db';
import { chunkPages, cleanText } from '../worker/lib/chunk';
import { MATERIAL_SUBJECT_HINTS } from '../database/seed/subjects';

const args = process.argv.slice(2);
const CONTEST = args.includes('--concurso') ? args[args.indexOf('--concurso') + 1] : 'banco-do-brasil';
const target = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--concurso');
const OCR = args.includes('--ocr'); const FORCE = args.includes('--force');
if (!target) { console.error('Uso: npm run import:pdfs -- "<pasta ou arquivo.pdf>" [--ocr] [--force]'); process.exit(1); }
const sql = getScriptSql();

function hasTesseract() { try { execFileSync('tesseract', ['--version'], { stdio: 'ignore' }); execFileSync('pdftoppm', ['-v'], { stdio: 'ignore' }); return true; } catch { return false; } }

async function listPdfs(p: string): Promise<string[]> {
  const s = await stat(p);
  if (s.isFile()) return extname(p).toLowerCase() === '.pdf' ? [p] : [];
  const out: string[] = [];
  for (const e of await readdir(p, { withFileTypes: true })) out.push(...(await listPdfs(join(p, e.name))));
  return out;
}

const SL_HINTS: Array<{ match: RegExp; subject: string }> = [
  { match: /portugu/i, subject: 'sl-lingua-portuguesa' }, { match: /racioc|lógic|logic/i, subject: 'sl-raciocinio-logico' },
  { match: /inform[aá]tica|excel|word|windows|internet|seguran/i, subject: 'sl-informatica' },
  { match: /legisla|constitui|lei org|estatuto|plano de carreira|organiza[cç][aã]o administrativa|processo administrativo/i, subject: 'sl-legislacao-geral' },
];
function classify(name: string) {
  if (CONTEST !== 'banco-do-brasil') {
    const hit = SL_HINTS.find((h) => h.match.test(name));
    return { subject: hit?.subject ?? (CONTEST === 'prefeitura-santa-luzia' ? 'sl-conhecimentos-especificos' : null), topic: null as string | null };
  }
  const hit = MATERIAL_SUBJECT_HINTS.find((h) => h.match.test(name));
  return { subject: hit?.subject ?? null, topic: hit?.topic ?? null };
}

async function ocrPage(file: string, page: number): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'pa-ocr-'));
  try {
    execFileSync('pdftoppm', ['-f', String(page), '-l', String(page), '-r', '200', '-png', file, join(dir, 'p')], { stdio: 'ignore' });
    const img = (await readdir(dir)).find((f) => f.endsWith('.png'));
    if (!img) return '';
    return execFileSync('tesseract', [join(dir, img), 'stdout', '-l', 'por'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } finally { await rm(dir, { recursive: true, force: true }); }
}

async function importOne(file: string, useOcr: boolean) {
  const buf = await readFile(file);
  const hash = createHash('sha256').update(buf).digest('hex');
  const name = basename(file);
  const { subject, topic } = classify(name);
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: true }).promise;
  const title = name.replace(/\.pdf$/i, '').replace(/^Apostila (de |-\s*)?/i, '').trim();

  const existing = await sql`select id, status from study_materials where file_hash = ${hash}`;
  let materialId: number; let startPage = 1;
  if (existing.length && !FORCE) {
    materialId = existing[0].id;
    if (['chunked', 'ready', 'embedded'].includes(existing[0].status)) { console.log(`↷ ${name}: já importado (hash idêntico) — ignorado.`); return; }
    const last = await sql`select coalesce(max(page_number), 0) last from document_pages where material_id = ${materialId}`;
    startPage = Number(last[0].last) + 1;
    console.log(`↻ ${name}: retomando da página ${startPage}`);
  } else {
    if (existing.length && FORCE) await sql`delete from study_materials where id = ${existing[0].id}`;
    const r = await sql`insert into study_materials (title, contest_id, subject_id, file_name, file_hash, file_size, pages, status, classification)
      values (${title}, (select id from contests where slug = ${CONTEST}), (select id from subjects where slug = ${subject}), ${name}, ${hash}, ${buf.length}, ${doc.numPages}, 'extracting', ${JSON.stringify({ subject, topic, source: 'import_local', ocr: useOcr })}::jsonb) returning id`;
    materialId = r[0].id;
    await sql`insert into processing_jobs (kind, status, material_id, label, total, checkpoint) values ('pdf_import', 'running', ${materialId}, ${title}, ${doc.numPages}, '{"page":0}'::jsonb)`;
  }
  const job = (await sql`select id from processing_jobs where material_id = ${materialId} and kind = 'pdf_import' order by id desc limit 1`)[0];
  const topicId = topic ? (await sql`select t.id from topics t join subjects s on s.id = t.subject_id where s.slug = ${subject} and t.name = ${topic}`)[0]?.id ?? null : null;

  let batch: Array<{ n: number; text: string; ocr: boolean }> = [];
  const flush = async () => {
    if (!batch.length) return;
    for (const p of batch) await sql`insert into document_pages (material_id, page_number, text, ocr) values (${materialId}, ${p.n}, ${p.text}, ${p.ocr}) on conflict (material_id, page_number) do update set text = excluded.text, ocr = excluded.ocr`;
    for (const ch of chunkPages(batch.filter((p) => p.text.trim()))) {
      const h = createHash('sha256').update(ch.content).digest('hex').slice(0, 40);
      await sql`insert into document_chunks (material_id, topic_id, page_start, page_end, content, token_count, content_hash) values (${materialId}, ${topicId}, ${ch.pageStart}, ${ch.pageEnd}, ${ch.content}, ${ch.tokenCount}, ${h}) on conflict do nothing`;
    }
    const last = batch.at(-1)!.n;
    await sql`update processing_jobs set progress = ${last}, checkpoint = ${JSON.stringify({ page: last })}::jsonb, updated_at = now() where id = ${job.id}`;
    process.stdout.write(`\r  ${name}: ${last}/${doc.numPages} páginas`);
    batch = [];
  };
  let ocrCount = 0;
  for (let n = startPage; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const tc = await page.getTextContent();
    let text = ''; let lastY: number | null = null;
    for (const it of tc.items as Array<{ str: string; transform: number[]; hasEOL?: boolean }>) { const y = it.transform?.[5]; if (lastY != null && y != null && Math.abs(y - lastY) > 2) text += '\n'; text += it.str; if (it.hasEOL) text += '\n'; lastY = y ?? lastY; }
    text = cleanText(text);
    let usedOcr = false;
    if (text.length < 40 && useOcr) { try { text = cleanText(await ocrPage(file, n)); usedOcr = true; ocrCount++; } catch (e) { await sql`insert into import_logs (job_id, level, message, data) values (${job.id}, 'warn', 'Falha no OCR', ${JSON.stringify({ page: n, error: (e as Error).message })}::jsonb)`; } }
    else if (text.length < 40) await sql`insert into import_logs (job_id, level, message, data) values (${job.id}, 'warn', 'Página sem texto (use --ocr)', ${JSON.stringify({ page: n })}::jsonb)`;
    batch.push({ n, text, ocr: usedOcr });
    if (batch.length >= 15) await flush();
  }
  await flush();
  await sql`update study_materials set status = 'chunked' where id = ${materialId}`;
  await sql`update processing_jobs set status = 'done', updated_at = now() where id = ${job.id}`;
  const exists = await sql`select 1 from processing_jobs where material_id = ${materialId} and kind = 'embeddings' and status <> 'done'`;
  if (!exists.length) await sql`insert into processing_jobs (kind, status, material_id, label, total) values ('embeddings', 'queued', ${materialId}, ${'Embeddings: ' + title}, (select count(*) from document_chunks where material_id = ${materialId}))`;
  const stats = await sql`select count(*) n from document_chunks where material_id = ${materialId}`;
  console.log(`\r✓ ${name}: ${doc.numPages} páginas, ${stats[0].n} trechos${ocrCount ? `, ${ocrCount} página(s) via OCR` : ''} · disciplina: ${subject ?? '—'}`);
}

const files = await listPdfs(target);
if (!files.length) { console.error('Nenhum PDF encontrado.'); process.exit(1); }
const useOcr = OCR && hasTesseract();
if (OCR && !useOcr) console.warn('⚠ --ocr solicitado, mas tesseract/pdftoppm não encontrados no PATH. Continuando sem OCR.');
const contestRow = await sql`select id, name from contests where slug = ${CONTEST}`;
if (!contestRow.length) { console.error(`Concurso desconhecido: ${CONTEST}`); process.exit(1); }
console.log(`Concurso: ${contestRow[0].name}\nInventário: ${files.length} PDF(s)\n`);
let failed = 0;
for (const f of files) { try { await importOne(f, useOcr); } catch (e) { failed++; console.error(`\n✗ ${basename(f)}: ${(e as Error).message}`); } }
console.log(`\nConcluído. ${files.length - failed} ok, ${failed} falha(s). Próximo passo: npm run embed`);
