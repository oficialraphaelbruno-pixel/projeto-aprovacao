/**
 * PROJETO APROVAÇÃO — schema relacional (Neon PostgreSQL + pgvector).
 * Convenções: ids serial/uuid conforme volume; user_id = id do usuário no Neon Auth (texto).
 * Nenhum binário de PDF é armazenado aqui: apenas metadados, texto indexado e progresso.
 */
import { sql } from 'drizzle-orm';
import {
  pgTable, serial, integer, bigint, text, boolean, timestamp, date, jsonb, real, numeric,
  primaryKey, uniqueIndex, index, vector, customType, check, uuid, smallint,
} from 'drizzle-orm/pg-core';

const tsvector = customType<{ data: string }>({ dataType: () => 'tsvector' });
const ts = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => ts('created_at').notNull().defaultNow();

/* ───────────────────────── Concursos-alvo (áreas separadas) ───────────────────────── */
/** Cada concurso é uma área isolada: disciplinas, questões, materiais, simulados, planos e flashcards não se misturam. */
export const contests = pgTable('contests', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  kind: text('kind').notNull(), // bancario | prefeitura
  organization: text('organization').notNull(),
  position: text('position').notNull(),
  board: text('board'),
  examDate: date('exam_date'),
  theme: jsonb('theme').notNull(), // cores e textos da área
  logo: text('logo'),
  icon: text('icon'),
  info: jsonb('info'), // estrutura da prova, links oficiais, datas
  sort: integer('sort').notNull().default(0),
  active: boolean('active').notNull().default(true),
  newsCheckedAt: timestamp('news_checked_at', { withTimezone: true }),
});
const contestRef = () => integer('contest_id').references(() => contests.id, { onDelete: 'cascade' });

/* ───────────────────────── Usuário e configurações ───────────────────────── */
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name'),
  role: text('role').notNull().default('student'), // student | admin
  createdAt: createdAt(),
  lastSeenAt: ts('last_seen_at'),
});

/**
 * Acesso de convidados/clientes. O titular (ADMIN_EMAILS) tem acesso total; qualquer outra conta precisa estar aqui e ativa.
 * contests = slugs das áreas liberadas (null = todas). ai_monthly_limit_brl = teto de gasto de IA do usuário no mês (null = sem teto).
 */
export const userAccess = pgTable('user_access', {
  email: text('email').primaryKey(),
  name: text('name'),
  authUserId: text('auth_user_id'),
  contests: text('contests').array(),
  aiMonthlyLimitBrl: numeric('ai_monthly_limit_brl', { precision: 10, scale: 2 }),
  features: text('features').array(), // recursos extras liberados (ex.: 'voice' = conversa por voz com IA)
  status: text('status').notNull().default('active'), // active | disabled
  notes: text('notes'),
  createdAt: createdAt(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

/** Teste de nivelamento por área de idioma (correção algorítmica no servidor). */
export const placementResults = pgTable('placement_results', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  contestId: integer('contest_id').notNull().references(() => contests.id, { onDelete: 'cascade' }),
  level: text('level').notNull(),
  correct: integer('correct').notNull(),
  total: integer('total').notNull(),
  detail: jsonb('detail').notNull(),
  createdAt: createdAt(),
}, (t) => [index('placement_user_idx').on(t.userId, t.contestId, t.createdAt)]);

/** Conversa por voz com IA (role-play). Turnos e feedback ficam salvos; o áudio não é guardado. */
export const voiceSessions = pgTable('voice_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  contestId: integer('contest_id').notNull().references(() => contests.id, { onDelete: 'cascade' }),
  scenario: text('scenario').notNull(),
  turns: jsonb('turns').notNull().default([]),
  feedback: jsonb('feedback'),
  createdAt: createdAt(),
  endedAt: ts('ended_at'),
}, (t) => [index('voice_sessions_user_idx').on(t.userId, t.contestId, t.createdAt)]);

export const profiles = pgTable('profiles', {
  userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  displayName: text('display_name'),
  targetExamId: integer('target_exam_id').references(() => exams.id, { onDelete: 'set null' }),
  activeContestId: integer('active_contest_id').references(() => contests.id, { onDelete: 'set null' }),
  examDate: date('exam_date'),
  dailyMinutes: integer('daily_minutes').notNull().default(120),
  studyDays: jsonb('study_days').$type<number[]>().notNull().default([1, 2, 3, 4, 5, 6]),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

export const userPreferences = pgTable('user_preferences', {
  userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  theme: text('theme').notNull().default('system'),
  pomodoroFocus: integer('pomodoro_focus').notNull().default(25),
  pomodoroBreak: integer('pomodoro_break').notNull().default(5),
  dailyNewCards: integer('daily_new_cards').notNull().default(20),
  desiredRetention: real('desired_retention').notNull().default(0.9),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

export const userGoals = pgTable('user_goals', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(), // why | financial | personal | career
  title: text('title').notNull(),
  description: text('description'),
  targetValue: numeric('target_value', { precision: 14, scale: 2 }),
  targetDate: date('target_date'),
  achievedAt: ts('achieved_at'),
  createdAt: createdAt(),
}, (t) => [index('user_goals_user_idx').on(t.userId)]);

export const systemSettings = pgTable('system_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

export const userSessions = pgTable('user_sessions', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  ip: text('ip'),
  userAgent: text('user_agent'),
  createdAt: createdAt(),
}, (t) => [index('user_sessions_user_idx').on(t.userId, t.createdAt)]);

export const loginAttempts = pgTable('login_attempts', {
  key: text('key').primaryKey(), // ip ou email normalizado
  failures: integer('failures').notNull().default(0),
  lockedUntil: ts('locked_until'),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

/* ───────────────────────── Concursos e materiais ───────────────────────── */
export const institutions = pgTable('institutions', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  acronym: text('acronym').notNull().unique(),
  kind: text('kind').notNull(), // bank | board
  website: text('website'),
});

export const exams = pgTable('exams', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  institutionId: integer('institution_id').notNull().references(() => institutions.id),
  boardId: integer('board_id').references(() => institutions.id),
  name: text('name').notNull(),
  year: integer('year').notNull(),
  status: text('status').notNull().default('past'), // past | open | expected
  notes: text('notes'),
});

export const examPositions = pgTable('exam_positions', {
  id: serial('id').primaryKey(),
  examId: integer('exam_id').notNull().references(() => exams.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  vacancies: text('vacancies'),
  salary: numeric('salary', { precision: 10, scale: 2 }),
  workload: text('workload'),
});

export const examNotices = pgTable('exam_notices', {
  id: serial('id').primaryKey(),
  examId: integer('exam_id').notNull().references(() => exams.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(), // edital | retificacao | gabarito | resultado
  title: text('title').notNull(),
  url: text('url'),
  publishedAt: date('published_at'),
  notes: text('notes'),
});

export const examPapers = pgTable('exam_papers', {
  id: serial('id').primaryKey(),
  examId: integer('exam_id').notNull().references(() => exams.id, { onDelete: 'cascade' }),
  positionId: integer('position_id').references(() => examPositions.id),
  title: text('title').notNull(),
  year: integer('year').notNull(),
  bookletVersion: text('booklet_version'),
  totalQuestions: integer('total_questions'),
  durationMinutes: integer('duration_minutes'),
  scoring: jsonb('scoring'), // pesos e critérios oficiais
  sourceUrl: text('source_url'),
  answerKeyUrl: text('answer_key_url'),
  licenseNote: text('license_note'),
  status: text('status').notNull().default('reference'), // reference | imported | validated
  createdAt: createdAt(),
});

export const subjects = pgTable('subjects', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  block: text('block'), // básicos | específicos
  color: text('color').notNull().default('#0f766e'),
  icon: text('icon').notNull().default('book'),
  examQuestions: integer('exam_questions'), // nº de questões no último edital BB
  weight: real('weight').notNull().default(1),
  sort: integer('sort').notNull().default(0),
});

export const topics = pgTable('topics', {
  id: serial('id').primaryKey(),
  subjectId: integer('subject_id').notNull().references(() => subjects.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
  syllabusRef: text('syllabus_ref'),
  incidence: integer('incidence').notNull().default(0), // ocorrências em provas importadas
  sort: integer('sort').notNull().default(0),
  lesson: jsonb('lesson'), // lição curta (área de idiomas): { intro, points[], examples[{en,pt}], tip }
}, (t) => [uniqueIndex('topics_subject_slug_uq').on(t.subjectId, t.slug)]);

export const subtopics = pgTable('subtopics', {
  id: serial('id').primaryKey(),
  topicId: integer('topic_id').notNull().references(() => topics.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  sort: integer('sort').notNull().default(0),
});

export const studyMaterials = pgTable('study_materials', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  subjectId: integer('subject_id').references(() => subjects.id),
  fileName: text('file_name').notNull(),
  fileHash: text('file_hash').notNull().unique(), // sha256
  fileSize: bigint('file_size', { mode: 'number' }),
  storageKey: text('storage_key'), // objeto privado (Neon Object Storage / R2); nunca no Postgres
  pages: integer('pages'),
  author: text('author'),
  publishedYear: integer('published_year'),
  relevance: smallint('relevance').notNull().default(3), // 1-5
  status: text('status').notNull().default('pending'), // pending | extracting | chunked | embedded | ready | failed
  classification: jsonb('classification'),
  createdAt: createdAt(),
});

export const documentPages = pgTable('document_pages', {
  id: serial('id').primaryKey(),
  materialId: integer('material_id').notNull().references(() => studyMaterials.id, { onDelete: 'cascade' }),
  pageNumber: integer('page_number').notNull(),
  text: text('text').notNull(),
  ocr: boolean('ocr').notNull().default(false),
}, (t) => [uniqueIndex('document_pages_uq').on(t.materialId, t.pageNumber)]);

export const documentChunks = pgTable('document_chunks', {
  id: serial('id').primaryKey(),
  materialId: integer('material_id').notNull().references(() => studyMaterials.id, { onDelete: 'cascade' }),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
  pageStart: integer('page_start').notNull(),
  pageEnd: integer('page_end').notNull(),
  content: text('content').notNull(),
  tokenCount: integer('token_count').notNull(),
  contentHash: text('content_hash').notNull(),
  tsv: tsvector('tsv').generatedAlwaysAs(sql`to_tsvector('portuguese', content)`),
}, (t) => [
  uniqueIndex('document_chunks_hash_uq').on(t.materialId, t.contentHash),
  index('document_chunks_tsv_idx').using('gin', t.tsv),
  index('document_chunks_material_idx').on(t.materialId),
]);

export const documentEmbeddings = pgTable('document_embeddings', {
  chunkId: integer('chunk_id').primaryKey().references(() => documentChunks.id, { onDelete: 'cascade' }),
  model: text('model').notNull(),
  embedding: vector('embedding', { dimensions: 1536 }).notNull(),
  createdAt: createdAt(),
}, (t) => [index('document_embeddings_hnsw').using('hnsw', t.embedding.op('vector_cosine_ops'))]);

export const sourceReferences = pgTable('source_references', {
  id: serial('id').primaryKey(),
  kind: text('kind').notNull(), // exam | notice | law | material | website
  title: text('title').notNull(),
  url: text('url'),
  citation: text('citation'),
  accessedAt: date('accessed_at'),
  notes: text('notes'),
});

/* ───────────────────────── Banco de questões ───────────────────────── */
export const questions = pgTable('questions', {
  id: serial('id').primaryKey(),
  subjectId: integer('subject_id').notNull().references(() => subjects.id),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
  origin: text('origin').notNull(), // official | ai | manual
  examPaperId: integer('exam_paper_id').references(() => examPapers.id, { onDelete: 'set null' }),
  numberInPaper: integer('number_in_paper'),
  statement: text('statement').notNull(),
  difficulty: smallint('difficulty').notNull().default(3),
  status: text('status').notNull().default('active'), // active | annulled | draft
  sourceReferenceId: integer('source_reference_id').references(() => sourceReferences.id),
  aiContentId: integer('ai_content_id'),
  contentHash: text('content_hash').notNull().unique(),
  createdAt: createdAt(),
}, (t) => [
  index('questions_subject_idx').on(t.subjectId, t.topicId),
  index('questions_origin_idx').on(t.origin, t.status),
  check('questions_origin_ck', sql`${t.origin} in ('official','ai','manual')`),
]);

export const questionOptions = pgTable('question_options', {
  id: serial('id').primaryKey(),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  text: text('text').notNull(),
}, (t) => [uniqueIndex('question_options_uq').on(t.questionId, t.label)]);

export const questionImages = pgTable('question_images', {
  id: serial('id').primaryKey(),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  storageKey: text('storage_key').notNull(),
  alt: text('alt'),
});

export const answerKeys = pgTable('answer_keys', {
  questionId: integer('question_id').primaryKey().references(() => questions.id, { onDelete: 'cascade' }),
  correctLabel: text('correct_label'),
  isFinal: boolean('is_final').notNull().default(false),
  changedFrom: text('changed_from'),
  annulled: boolean('annulled').notNull().default(false),
  source: text('source'),
  validatedAt: ts('validated_at'),
});

export const questionAttempts = pgTable('question_attempts', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  selectedLabel: text('selected_label'),
  isCorrect: boolean('is_correct').notNull(),
  timeMs: integer('time_ms'),
  context: text('context').notNull().default('practice'), // practice | simulation | review | game
  createdAt: createdAt(),
}, (t) => [
  index('question_attempts_user_idx').on(t.userId, t.createdAt),
  index('question_attempts_q_idx').on(t.userId, t.questionId),
]);

export const questionFavorites = pgTable('question_favorites', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.questionId] })]);

export const questionComments = pgTable('question_comments', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  createdAt: createdAt(),
});

export const questionCategories = pgTable('question_categories', {
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  category: text('category').notNull(), // ex.: pegadinha, cálculo, literalidade
}, (t) => [primaryKey({ columns: [t.questionId, t.category] })]);

export const questionExplanations = pgTable('question_explanations', {
  id: serial('id').primaryKey(),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  origin: text('origin').notNull(), // ai | manual | official
  model: text('model'),
  references: jsonb('references'),
  createdAt: createdAt(),
}, (t) => [index('question_explanations_q_idx').on(t.questionId)]);

/* ───────────────────────── Simulados ───────────────────────── */
export const simulations = pgTable('simulations', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  kind: text('kind').notNull(), // official | adaptive | custom | mini | errors
  examPaperId: integer('exam_paper_id').references(() => examPapers.id),
  durationMinutes: integer('duration_minutes').notNull(),
  config: jsonb('config'),
  createdBy: text('created_by').notNull().default('user'), // user | ai
  createdAt: createdAt(),
}, (t) => [index('simulations_user_idx').on(t.userId, t.createdAt)]);

export const simulationQuestions = pgTable('simulation_questions', {
  simulationId: integer('simulation_id').notNull().references(() => simulations.id, { onDelete: 'cascade' }),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
}, (t) => [primaryKey({ columns: [t.simulationId, t.questionId] })]);

export const simulationSessions = pgTable('simulation_sessions', {
  id: serial('id').primaryKey(),
  simulationId: integer('simulation_id').notNull().references(() => simulations.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('in_progress'), // in_progress | finished | abandoned
  startedAt: ts('started_at').notNull().defaultNow(),
  finishedAt: ts('finished_at'),
});

export const simulationAnswers = pgTable('simulation_answers', {
  sessionId: integer('session_id').notNull().references(() => simulationSessions.id, { onDelete: 'cascade' }),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  selectedLabel: text('selected_label'),
  answeredAt: ts('answered_at').notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.sessionId, t.questionId] })]);

export const simulationResults = pgTable('simulation_results', {
  sessionId: integer('session_id').primaryKey().references(() => simulationSessions.id, { onDelete: 'cascade' }),
  correct: integer('correct').notNull(),
  wrong: integer('wrong').notNull(),
  blank: integer('blank').notNull(),
  annulled: integer('annulled').notNull().default(0),
  score: real('score').notNull(),
  perSubject: jsonb('per_subject').notNull(),
  durationSeconds: integer('duration_seconds'),
});

export const simulationReports = pgTable('simulation_reports', {
  sessionId: integer('session_id').primaryKey().references(() => simulationSessions.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  origin: text('origin').notNull().default('computed'),
  createdAt: createdAt(),
});

/* ───────────────────────── Memorização e revisão (FSRS) ───────────────────────── */
const fsrsCols = () => ({
  due: ts('due').notNull().defaultNow(),
  stability: real('stability').notNull().default(0),
  difficulty: real('difficulty').notNull().default(0),
  elapsedDays: real('elapsed_days').notNull().default(0),
  scheduledDays: real('scheduled_days').notNull().default(0),
  learningSteps: integer('learning_steps').notNull().default(0),
  reps: integer('reps').notNull().default(0),
  lapses: integer('lapses').notNull().default(0),
  state: smallint('state').notNull().default(0), // 0 New 1 Learning 2 Review 3 Relearning
  lastReview: ts('last_review'),
});

export const flashcardDecks = pgTable('flashcard_decks', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  subjectId: integer('subject_id').references(() => subjects.id),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
  origin: text('origin').notNull().default('manual'), // manual | ai | system
  createdAt: createdAt(),
}, (t) => [index('flashcard_decks_user_idx').on(t.userId)]);

export const flashcards = pgTable('flashcards', {
  id: serial('id').primaryKey(),
  deckId: integer('deck_id').notNull().references(() => flashcardDecks.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  front: text('front').notNull(),
  back: text('back').notNull(),
  sourceChunkId: integer('source_chunk_id').references(() => documentChunks.id, { onDelete: 'set null' }),
  origin: text('origin').notNull().default('manual'),
  contentHash: text('content_hash').notNull(),
  suspended: boolean('suspended').notNull().default(false),
  createdAt: createdAt(),
  ...fsrsCols(),
}, (t) => [
  index('flashcards_due_idx').on(t.userId, t.due),
  uniqueIndex('flashcards_dedupe_uq').on(t.deckId, t.contentHash),
]);

export const flashcardReviews = pgTable('flashcard_reviews', {
  id: serial('id').primaryKey(),
  flashcardId: integer('flashcard_id').notNull().references(() => flashcards.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  rating: smallint('rating').notNull(), // 1 Esqueci 2 Difícil 3 Bom 4 Fácil
  stateBefore: smallint('state_before').notNull(),
  scheduledDays: real('scheduled_days').notNull(),
  stability: real('stability').notNull(),
  difficulty: real('difficulty').notNull(),
  durationMs: integer('duration_ms'),
  reviewedAt: ts('reviewed_at').notNull().defaultNow(),
}, (t) => [index('flashcard_reviews_user_idx').on(t.userId, t.reviewedAt)]);

/** Revisão espaçada genérica para itens que não são flashcards (questões erradas, fórmulas, conceitos). */
export const reviewSchedule = pgTable('review_schedule', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  itemType: text('item_type').notNull(), // question | formula | glossary | topic
  itemId: integer('item_id').notNull(),
  createdAt: createdAt(),
  ...fsrsCols(),
}, (t) => [
  uniqueIndex('review_schedule_item_uq').on(t.userId, t.itemType, t.itemId),
  index('review_schedule_due_idx').on(t.userId, t.due),
]);

export const reviewSessions = pgTable('review_sessions', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  startedAt: ts('started_at').notNull().defaultNow(),
  finishedAt: ts('finished_at'),
  itemsReviewed: integer('items_reviewed').notNull().default(0),
  correct: integer('correct').notNull().default(0),
});

export const errorCategories = pgTable('error_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
});

export const errorNotebook = pgTable('error_notebook', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  categoryId: integer('category_id').references(() => errorCategories.id),
  note: text('note'),
  timesWrong: integer('times_wrong').notNull().default(1),
  resolvedAt: ts('resolved_at'),
  createdAt: createdAt(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('error_notebook_uq').on(t.userId, t.questionId)]);

export const memoryPerformance = pgTable('memory_performance', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  day: date('day').notNull(),
  reviews: integer('reviews').notNull().default(0),
  again: integer('again').notNull().default(0),
  hard: integer('hard').notNull().default(0),
  good: integer('good').notNull().default(0),
  easy: integer('easy').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);

/* ───────────────────────── Planejamento e desempenho ───────────────────────── */
export const studyPlans = pgTable('study_plans', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  examId: integer('exam_id').references(() => exams.id),
  startDate: date('start_date').notNull(),
  endDate: date('end_date'),
  weeklyHours: real('weekly_hours').notNull(),
  config: jsonb('config'),
  active: boolean('active').notNull().default(true),
  createdBy: text('created_by').notNull().default('user'),
  createdAt: createdAt(),
});

export const studyCycles = pgTable('study_cycles', {
  id: serial('id').primaryKey(),
  planId: integer('plan_id').notNull().references(() => studyPlans.id, { onDelete: 'cascade' }),
  subjectId: integer('subject_id').notNull().references(() => subjects.id),
  minutes: integer('minutes').notNull(),
  position: integer('position').notNull(),
  completedMinutes: integer('completed_minutes').notNull().default(0),
});

export const studySessions = pgTable('study_sessions', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  subjectId: integer('subject_id').references(() => subjects.id),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
  kind: text('kind').notNull(), // pomodoro | reading | questions | review | guided
  plannedMinutes: integer('planned_minutes'),
  actualMinutes: integer('actual_minutes'),
  plan: jsonb('plan'), // blocos da sessão personalizada
  notes: text('notes'),
  startedAt: ts('started_at').notNull().defaultNow(),
  endedAt: ts('ended_at'),
}, (t) => [index('study_sessions_user_idx').on(t.userId, t.startedAt)]);

export const studyGoals = pgTable('study_goals', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  period: text('period').notNull(), // daily | weekly
  metric: text('metric').notNull(), // minutes | questions | flashcards | simulations
  target: integer('target').notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('study_goals_uq').on(t.userId, t.period, t.metric)]);

export const userProgress = pgTable('user_progress', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  topicId: integer('topic_id').notNull().references(() => topics.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('not_started'), // not_started | studying | reviewed | mastered
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.topicId] })]);

export const subjectPerformance = pgTable('subject_performance', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  subjectId: integer('subject_id').notNull().references(() => subjects.id, { onDelete: 'cascade' }),
  attempts: integer('attempts').notNull().default(0),
  correct: integer('correct').notNull().default(0),
  lastAttemptAt: ts('last_attempt_at'),
}, (t) => [primaryKey({ columns: [t.userId, t.subjectId] })]);

export const topicPerformance = pgTable('topic_performance', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  topicId: integer('topic_id').notNull().references(() => topics.id, { onDelete: 'cascade' }),
  attempts: integer('attempts').notNull().default(0),
  correct: integer('correct').notNull().default(0),
  lastAttemptAt: ts('last_attempt_at'),
}, (t) => [primaryKey({ columns: [t.userId, t.topicId] })]);

export const studyStatistics = pgTable('study_statistics', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  day: date('day').notNull(),
  minutes: integer('minutes').notNull().default(0),
  questions: integer('questions').notNull().default(0),
  correct: integer('correct').notNull().default(0),
  flashcards: integer('flashcards').notNull().default(0),
  xp: integer('xp').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);

export const dailyTasks = pgTable('daily_tasks', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  period: text('period').notNull(), // daily | weekly
  periodStart: date('period_start').notNull(),
  metric: text('metric').notNull(), // questions | flashcards | minutes | games | simulations
  title: text('title').notNull(),
  target: integer('target').notNull(),
  progress: integer('progress').notNull().default(0),
  xpReward: integer('xp_reward').notNull(),
  completedAt: ts('completed_at'),
}, (t) => [uniqueIndex('daily_tasks_uq').on(t.userId, t.period, t.periodStart, t.metric)]);

/* ───────────────────────── Gamificação ───────────────────────── */
export const games = pgTable('games', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  mechanic: text('mechanic').notNull(),
  sort: integer('sort').notNull().default(0),
});

export const gameQuestions = pgTable('game_questions', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  gameSlug: text('game_slug').notNull(),
  prompt: text('prompt').notNull(),
  answer: text('answer').notNull(),
  options: jsonb('options').$type<string[]>(),
  explanation: text('explanation'),
  subjectId: integer('subject_id').references(() => subjects.id),
  source: text('source').notNull(), // glossary | formula | manual | ai
  difficulty: smallint('difficulty').notNull().default(2),
  contentHash: text('content_hash').notNull().unique(),
}, (t) => [index('game_questions_slug_idx').on(t.gameSlug)]);

export const gameSessions = pgTable('game_sessions', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  gameSlug: text('game_slug').notNull(),
  score: integer('score').notNull().default(0),
  correct: integer('correct').notNull().default(0),
  wrong: integer('wrong').notNull().default(0),
  maxStreak: integer('max_streak').notNull().default(0),
  durationSeconds: integer('duration_seconds'),
  startedAt: ts('started_at').notNull().defaultNow(),
  finishedAt: ts('finished_at'),
}, (t) => [index('game_sessions_user_idx').on(t.userId, t.gameSlug)]);

export const gameResults = pgTable('game_results', {
  id: serial('id').primaryKey(),
  sessionId: integer('session_id').notNull().references(() => gameSessions.id, { onDelete: 'cascade' }),
  gameQuestionId: integer('game_question_id').references(() => gameQuestions.id, { onDelete: 'set null' }),
  refType: text('ref_type'), // glossary | formula | question
  refId: integer('ref_id'),
  correct: boolean('correct').notNull(),
  timeMs: integer('time_ms'),
});

export const achievements = pgTable('achievements', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  icon: text('icon').notNull(),
  xp: integer('xp').notNull(),
  criteria: jsonb('criteria').notNull(), // { metric, gte }
});

export const userAchievements = pgTable('user_achievements', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  achievementId: integer('achievement_id').notNull().references(() => achievements.id, { onDelete: 'cascade' }),
  unlockedAt: ts('unlocked_at').notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.achievementId] })]);

export const userLevels = pgTable('user_levels', {
  userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  xpTotal: integer('xp_total').notNull().default(0),
  level: integer('level').notNull().default(1),
  streakDays: integer('streak_days').notNull().default(0),
  bestStreak: integer('best_streak').notNull().default(0),
  lastActiveDate: date('last_active_date'),
});

export const xpTransactions = pgTable('xp_transactions', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(),
  reason: text('reason').notNull(),
  refType: text('ref_type'),
  refId: text('ref_id'),
  createdAt: createdAt(),
}, (t) => [index('xp_transactions_user_idx').on(t.userId, t.createdAt)]);

export const motivationalQuotes = pgTable('motivational_quotes', {
  id: serial('id').primaryKey(),
  text: text('text').notNull().unique(),
  theme: text('theme').notNull(),
  active: boolean('active').notNull().default(true),
});

/* ───────────────────────── Inteligência artificial ───────────────────────── */
export const chatConversations = pgTable('chat_conversations', {
  contestId: contestRef(),
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull().default('Nova conversa'),
  summary: text('summary'), // resumo incremental: evita reenviar histórico inteiro
  lastResponseId: text('last_response_id'),
  createdAt: createdAt(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [index('chat_conversations_user_idx').on(t.userId, t.updatedAt)]);

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  conversationId: uuid('conversation_id').notNull().references(() => chatConversations.id, { onDelete: 'cascade' }),
  role: text('role').notNull(), // user | assistant | tool
  content: text('content').notNull(),
  toolCalls: jsonb('tool_calls'),
  references: jsonb('references'),
  inputTokens: integer('input_tokens'),
  outputTokens: integer('output_tokens'),
  createdAt: createdAt(),
}, (t) => [index('chat_messages_conv_idx').on(t.conversationId, t.createdAt)]);

export const aiGeneratedContents = pgTable('ai_generated_contents', {
  id: serial('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  kind: text('kind').notNull(), // flashcards | questions | summary | mindmap | explanation | essay_review
  promptHash: text('prompt_hash').notNull(),
  input: jsonb('input').notNull(),
  output: jsonb('output').notNull(),
  model: text('model').notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('ai_generated_contents_cache_uq').on(t.kind, t.promptHash)]);

export const aiUsageLogs = pgTable('ai_usage_logs', {
  id: serial('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  feature: text('feature').notNull(),
  model: text('model').notNull(),
  inputTokens: integer('input_tokens').notNull().default(0),
  cachedTokens: integer('cached_tokens').notNull().default(0),
  outputTokens: integer('output_tokens').notNull().default(0),
  costUsd: numeric('cost_usd', { precision: 12, scale: 6 }).notNull().default('0'),
  costBrl: numeric('cost_brl', { precision: 12, scale: 4 }).notNull().default('0'),
  status: text('status').notNull(), // ok | error | blocked
  requestId: text('request_id'),
  errorMessage: text('error_message'),
  createdAt: createdAt(),
}, (t) => [index('ai_usage_logs_created_idx').on(t.createdAt)]);

export const aiModels = pgTable('ai_models', {
  id: text('id').primaryKey(),
  purpose: text('purpose').notNull(), // chat | cheap | embedding
  inputPerMtok: numeric('input_per_mtok', { precision: 10, scale: 4 }).notNull(),
  cachedInputPerMtok: numeric('cached_input_per_mtok', { precision: 10, scale: 4 }).notNull().default('0'),
  outputPerMtok: numeric('output_per_mtok', { precision: 10, scale: 4 }).notNull().default('0'),
  active: boolean('active').notNull().default(true),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

export const aiSettings = pgTable('ai_settings', {
  id: smallint('id').primaryKey().default(1), // configuração global (app de uso pessoal)
  monthlyBudgetBrl: numeric('monthly_budget_brl', { precision: 10, scale: 2 }).notNull().default('20'),
  usdBrlRate: numeric('usd_brl_rate', { precision: 8, scale: 4 }).notNull().default('5.5'),
  chatModel: text('chat_model').notNull().default('gpt-5-mini'),
  cheapModel: text('cheap_model').notNull().default('gpt-5-nano'),
  embeddingModel: text('embedding_model').notNull().default('text-embedding-3-small'),
  aiEnabled: boolean('ai_enabled').notNull().default(true),
  maxOutputTokens: integer('max_output_tokens').notNull().default(1800),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [check('ai_settings_singleton', sql`${t.id} = 1`)]);

/** Livro-razão mensal: reserva atômica antes da chamada, liquidação após resposta. */
export const aiBudgetLedger = pgTable('ai_budget_ledger', {
  month: text('month').primaryKey(), // YYYY-MM
  spentBrl: numeric('spent_brl', { precision: 12, scale: 4 }).notNull().default('0'),
  reservedBrl: numeric('reserved_brl', { precision: 12, scale: 4 }).notNull().default('0'),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

export const aiToolExecutions = pgTable('ai_tool_executions', {
  id: serial('id').primaryKey(),
  conversationId: uuid('conversation_id').references(() => chatConversations.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  toolName: text('tool_name').notNull(),
  args: jsonb('args').notNull(),
  result: jsonb('result'),
  status: text('status').notNull(), // ok | error | denied
  createdAt: createdAt(),
});

/* ───────────────────────── Materiais complementares ───────────────────────── */
export const financialGlossary = pgTable('financial_glossary', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  term: text('term').notNull().unique(),
  acronym: text('acronym'),
  definition: text('definition').notNull(),
  category: text('category').notNull(),
  subjectId: integer('subject_id').references(() => subjects.id),
  example: text('example'),
  source: text('source'),
});

export const financialFormulas = pgTable('financial_formulas', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  latex: text('latex').notNull(),
  description: text('description').notNull(),
  variables: jsonb('variables').$type<Record<string, string>>().notNull(),
  example: text('example'),
  category: text('category').notNull(),
  subjectId: integer('subject_id').references(() => subjects.id),
});

export const financialNews = pgTable('financial_news', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  url: text('url'),
  source: text('source').notNull(),
  topic: text('topic').notNull(),
  publishedAt: date('published_at'),
  createdAt: createdAt(),
});

/** Notícias sobre o próprio concurso (edital, inscrições, provas, resultados), buscadas automaticamente em feeds públicos. */
export const contestUpdates = pgTable('contest_updates', {
  id: serial('id').primaryKey(),
  contestId: integer('contest_id').notNull().references(() => contests.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  url: text('url').notNull(),
  source: text('source'),
  official: boolean('official').notNull().default(false),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('contest_updates_url_uq').on(t.contestId, t.url), index('contest_updates_recent_idx').on(t.contestId, t.publishedAt)]);

export const mindMaps = pgTable('mind_maps', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  subjectId: integer('subject_id').references(() => subjects.id),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
  data: jsonb('data').notNull(), // { label, children[] }
  origin: text('origin').notNull().default('manual'),
  createdAt: createdAt(),
});

export const studySummaries = pgTable('study_summaries', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  subjectId: integer('subject_id').references(() => subjects.id),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
  body: text('body').notNull(),
  origin: text('origin').notNull().default('manual'),
  references: jsonb('references'),
  createdAt: createdAt(),
});

export const personalNotes = pgTable('personal_notes', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  subjectId: integer('subject_id').references(() => subjects.id),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

export const essays = pgTable('essays', {
  contestId: contestRef(),
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  theme: text('theme').notNull(),
  body: text('body').notNull(),
  wordCount: integer('word_count').notNull(),
  createdAt: createdAt(),
});

export const essayReviews = pgTable('essay_reviews', {
  id: serial('id').primaryKey(),
  essayId: integer('essay_id').notNull().references(() => essays.id, { onDelete: 'cascade' }),
  score: real('score').notNull(),
  criteria: jsonb('criteria').notNull(),
  feedback: text('feedback').notNull(),
  model: text('model').notNull(),
  createdAt: createdAt(),
});

/* ───────────────────────── Administração ───────────────────────── */
export const processingJobs = pgTable('processing_jobs', {
  id: serial('id').primaryKey(),
  kind: text('kind').notNull(), // pdf_import | embeddings | exam_import
  status: text('status').notNull().default('queued'), // queued | running | paused | done | failed
  materialId: integer('material_id').references(() => studyMaterials.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  progress: integer('progress').notNull().default(0),
  total: integer('total').notNull().default(0),
  checkpoint: jsonb('checkpoint'),
  error: text('error'),
  attempts: integer('attempts').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [index('processing_jobs_status_idx').on(t.status, t.updatedAt)]);

export const importLogs = pgTable('import_logs', {
  id: serial('id').primaryKey(),
  jobId: integer('job_id').references(() => processingJobs.id, { onDelete: 'cascade' }),
  level: text('level').notNull(),
  message: text('message').notNull(),
  data: jsonb('data'),
  createdAt: createdAt(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: text('user_id'),
  action: text('action').notNull(),
  entity: text('entity'),
  entityId: text('entity_id'),
  data: jsonb('data'),
  ip: text('ip'),
  createdAt: createdAt(),
}, (t) => [index('audit_logs_created_idx').on(t.createdAt)]);

export const systemErrors = pgTable('system_errors', {
  id: serial('id').primaryKey(),
  route: text('route'),
  message: text('message').notNull(),
  stack: text('stack'),
  createdAt: createdAt(),
});

export const storageUsage = pgTable('storage_usage', {
  id: serial('id').primaryKey(),
  provider: text('provider').notNull(),
  bytes: bigint('bytes', { mode: 'number' }).notNull(),
  objects: integer('objects').notNull(),
  measuredAt: ts('measured_at').notNull().defaultNow(),
});

/** Contadores próprios (estimativas internas — não são dados oficiais do provedor). */
export const resourceUsage = pgTable('resource_usage', {
  provider: text('provider').notNull(), // cloudflare | neon | openai
  metric: text('metric').notNull(), // requests | ai_calls ...
  day: date('day').notNull(),
  value: bigint('value', { mode: 'number' }).notNull().default(0),
}, (t) => [primaryKey({ columns: [t.provider, t.metric, t.day] })]);

export const usageAlerts = pgTable('usage_alerts', {
  id: serial('id').primaryKey(),
  provider: text('provider').notNull(),
  metric: text('metric').notNull(),
  threshold: integer('threshold').notNull(), // 50 | 70 | 85 | 95
  period: text('period').notNull(), // YYYY-MM ou YYYY-MM-DD
  value: real('value').notNull(),
  limitValue: real('limit_value').notNull(),
  createdAt: createdAt(),
  acknowledgedAt: ts('acknowledged_at'),
}, (t) => [uniqueIndex('usage_alerts_uq').on(t.provider, t.metric, t.threshold, t.period)]);
