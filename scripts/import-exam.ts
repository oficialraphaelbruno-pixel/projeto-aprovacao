/**
 * Importador de provas OFICIAIS (caderno + gabarito definitivo) a partir de um JSON estruturado.
 * Uso: npm run import:exams -- data/exams/<arquivo>.json [--dry-run] [--validated]
 *
 * Regras: nada é inventado. O JSON deve ser transcrito do caderno e do gabarito DEFINITIVO publicados pela banca,
 * preservando ano, cargo, versão do caderno, anulações e alterações de gabarito. Validações automáticas bloqueiam
 * inconsistências; --validated registra que a conferência manual foi feita.
 * Formato: veja data/exams/EXEMPLO-FORMATO.json e docs/IMPORTAR-PROVAS.md.
 */
import 'dotenv/config';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { getScriptSql } from './lib/db';
import { classifyTopic } from './lib/topic-keywords';

const Label = z.enum(['A', 'B', 'C', 'D', 'E']);
const Schema = z.object({
  exam: z.string(), position: z.string(),
  paper: z.object({ title: z.string(), year: z.number().int(), bookletVersion: z.string().optional(), durationMinutes: z.number().int().optional(), sourceUrl: z.string().url(), answerKeyUrl: z.string().url(), licenseNote: z.string().optional(), scoring: z.record(z.string(), z.unknown()).optional(), finalKey: z.boolean().default(true) }),
  questions: z.array(z.object({
    number: z.number().int().positive(), subject: z.string(), topic: z.string().optional(), statement: z.string().min(10),
    options: z.record(Label, z.string()), answer: Label.nullable(), annulled: z.boolean().default(false), changedFrom: Label.nullable().optional(), sharedText: z.string().nullable().optional(), needsFigure: z.boolean().default(false),
  })).min(1),
});

const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
const DRY = process.argv.includes('--dry-run'); const VALIDATED = process.argv.includes('--validated');
if (!file) { console.error('Uso: npm run import:exams -- <arquivo.json> [--dry-run] [--validated]'); process.exit(1); }
const data = Schema.parse(JSON.parse(await readFile(file, 'utf8')));
const sql = getScriptSql();

// Validações automáticas
const problems: string[] = [];
const nums = new Set<number>();
const subjects = new Map((await sql`select id, slug from subjects`).map((r) => [r.slug as string, r.id as number]));
for (const q of data.questions) {
  if (nums.has(q.number)) problems.push(`Questão ${q.number} duplicada`); nums.add(q.number);
  if (!subjects.has(q.subject)) problems.push(`Q${q.number}: disciplina desconhecida "${q.subject}"`);
  const labels = Object.keys(q.options);
  if (labels.length < 4) problems.push(`Q${q.number}: menos de 4 alternativas`);
  if (!q.needsFigure && Object.values(q.options).some((v) => !v.trim())) problems.push(`Q${q.number}: alternativa vazia (marque needsFigure ou corrija)`);
  if (!q.annulled && (!q.answer || !labels.includes(q.answer))) problems.push(`Q${q.number}: gabarito ausente ou fora das alternativas`);
}
const examRow = (await sql`select id from exams where slug = ${data.exam}`)[0];
if (!examRow) problems.push(`Concurso "${data.exam}" não cadastrado (veja tabela exams)`);
console.log(`${data.paper.title}: ${data.questions.length} questões · gabarito ${data.paper.finalKey ? 'definitivo' : 'PRELIMINAR'} · ${data.questions.filter((q) => q.needsFigure).length} dependem de figura (rascunho) · ${data.questions.filter((q) => q.annulled).length} anulada(s) · ${data.questions.filter((q) => q.changedFrom).length} gabarito(s) alterado(s)`);
if (problems.length) { console.error('✗ Validação falhou:\n - ' + problems.join('\n - ')); process.exit(1); }
if (DRY) { console.log('✓ Validação OK (dry-run, nada gravado).'); process.exit(0); }

const pos = (await sql`select id from exam_positions where exam_id = ${examRow.id} and name = ${data.position}`)[0] ?? (await sql`insert into exam_positions (exam_id, name) values (${examRow.id}, ${data.position}) returning id`)[0];
const ref = (await sql`select id from source_references where kind = 'exam' and url = ${data.paper.sourceUrl} limit 1`)[0] ?? (await sql`insert into source_references (kind, title, url, citation, accessed_at, notes) values ('exam', ${data.paper.title}, ${data.paper.sourceUrl}, ${`Gabarito: ${data.paper.answerKeyUrl}`}, current_date, ${data.paper.licenseNote ?? null}) returning id`)[0];
const existing = (await sql`select id from exam_papers where exam_id = ${examRow.id} and title = ${data.paper.title} and coalesce(booklet_version, '') = ${data.paper.bookletVersion ?? ''}`)[0];
const paper = existing ?? (await sql`insert into exam_papers (exam_id, position_id, title, year, booklet_version, total_questions, duration_minutes, scoring, source_url, answer_key_url, license_note, status)
  values (${examRow.id}, ${pos.id}, ${data.paper.title}, ${data.paper.year}, ${data.paper.bookletVersion ?? null}, ${data.questions.length}, ${data.paper.durationMinutes ?? null}, ${JSON.stringify(data.paper.scoring ?? {})}::jsonb, ${data.paper.sourceUrl}, ${data.paper.answerKeyUrl}, ${data.paper.licenseNote ?? null}, ${VALIDATED ? 'validated' : 'imported'}) returning id`)[0];
let created = 0;
for (const q of data.questions) {
  const statement = q.sharedText ? `**Texto-base:**\n\n${q.sharedText}\n\n**Questão:** ${q.statement}` : q.statement;
  const hash = createHash('sha256').update(`${data.exam}|${data.paper.title}|${data.paper.bookletVersion ?? ''}|${q.number}`).digest('hex').slice(0, 48);
  // Tópico: informado no JSON ou classificado por palavras-chave (algorítmico, sem IA)
  const topicName = q.topic ?? classifyTopic(q.subject, `${q.statement} ${Object.values(q.options).join(' ')}`);
  const topicId = topicName ? (await sql`select t.id from topics t where t.subject_id = ${subjects.get(q.subject)} and (t.name = ${topicName} or t.name ilike ${'%' + topicName + '%'}) order by (t.name = ${topicName}) desc limit 1`)[0]?.id ?? null : null;
  if (topicName && !topicId) console.warn(`  ⚠ Q${q.number}: tópico "${topicName}" não encontrado`);
  const r = await sql`insert into questions (subject_id, topic_id, origin, exam_paper_id, number_in_paper, statement, status, source_reference_id, content_hash)
    values (${subjects.get(q.subject)}, ${topicId}, 'official', ${paper.id}, ${q.number}, ${statement}, ${q.annulled ? 'annulled' : q.needsFigure ? 'draft' : 'active'}, ${ref.id}, ${hash})
    on conflict (content_hash) do update set statement = excluded.statement, status = excluded.status, topic_id = excluded.topic_id returning id, (xmax = 0) inserted`;
  const qid = r[0].id; if (r[0].inserted) created++;
  await sql`delete from question_options where question_id = ${qid}`;
  for (const [label, text] of Object.entries(q.options)) await sql`insert into question_options (question_id, label, text) values (${qid}, ${label}, ${text})`;
  await sql`insert into answer_keys (question_id, correct_label, is_final, changed_from, annulled, source, validated_at) values (${qid}, ${q.answer}, ${data.paper.finalKey}, ${q.changedFrom ?? null}, ${q.annulled}, ${data.paper.answerKeyUrl}, ${VALIDATED ? new Date().toISOString() : null})
    on conflict (question_id) do update set correct_label = excluded.correct_label, is_final = excluded.is_final, changed_from = excluded.changed_from, annulled = excluded.annulled, source = excluded.source, validated_at = coalesce(excluded.validated_at, answer_keys.validated_at)`;
}
// Atualiza a incidência dos tópicos (Raio-X da banca)
await sql`update topics t set incidence = (select count(*) from questions q where q.topic_id = t.id and q.origin = 'official')`;
console.log(`✓ Importado: ${created} nova(s), ${data.questions.length - created} atualizada(s). Prova id ${paper.id}.`);
