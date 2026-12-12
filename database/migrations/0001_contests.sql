CREATE TABLE "contests" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"short_name" text NOT NULL,
	"kind" text NOT NULL,
	"organization" text NOT NULL,
	"position" text NOT NULL,
	"board" text,
	"exam_date" date,
	"theme" jsonb NOT NULL,
	"logo" text,
	"icon" text,
	"info" jsonb,
	"sort" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "contests_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "chat_conversations" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "essays" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "financial_formulas" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "financial_glossary" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "financial_news" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "flashcard_decks" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "game_questions" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "mind_maps" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "personal_notes" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "active_contest_id" integer;--> statement-breakpoint
ALTER TABLE "simulations" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "study_materials" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "study_plans" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "study_summaries" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "subjects" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "chat_conversations" ADD CONSTRAINT "chat_conversations_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "essays" ADD CONSTRAINT "essays_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exams" ADD CONSTRAINT "exams_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_formulas" ADD CONSTRAINT "financial_formulas_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_glossary" ADD CONSTRAINT "financial_glossary_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_news" ADD CONSTRAINT "financial_news_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flashcard_decks" ADD CONSTRAINT "flashcard_decks_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_questions" ADD CONSTRAINT "game_questions_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mind_maps" ADD CONSTRAINT "mind_maps_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_notes" ADD CONSTRAINT "personal_notes_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_active_contest_id_contests_id_fk" FOREIGN KEY ("active_contest_id") REFERENCES "public"."contests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulations" ADD CONSTRAINT "simulations_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_materials" ADD CONSTRAINT "study_materials_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plans" ADD CONSTRAINT "study_plans_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_summaries" ADD CONSTRAINT "study_summaries_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "contests" ("slug","name","short_name","kind","organization","position","board","theme","logo","icon","sort")
VALUES ('banco-do-brasil','Banco do Brasil — Escriturário (Agente Comercial)','Bancário','bancario','Banco do Brasil','Escriturário – Agente Comercial','Cesgranrio',
  '{"primary":"#465eff","primaryDark":"#2a3bd1","accent":"#fcfc30","accentSoft":"#fdfd8a","navy":"#0b1660","petrol":"#2433a6","onAccent":"#0b1660","headline":"Rumo ao Banco do Brasil","disclaimer":"Plataforma pessoal de estudos, sem vínculo com o Banco do Brasil."}'::jsonb,
  '/bb-logo.png','/bb-logo.png',0)
ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
UPDATE "subjects" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "exams" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "study_materials" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "simulations" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "flashcard_decks" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "study_plans" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "study_sessions" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "chat_conversations" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "financial_glossary" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "financial_formulas" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "game_questions" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "financial_news" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "mind_maps" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "study_summaries" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "personal_notes" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
UPDATE "essays" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "subjects_contest_idx" ON "subjects" ("contest_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "game_questions_contest_idx" ON "game_questions" ("contest_id", "game_slug");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "flashcard_decks_contest_idx" ON "flashcard_decks" ("user_id", "contest_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "simulations_contest_idx" ON "simulations" ("user_id", "contest_id");
