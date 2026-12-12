ALTER TABLE "game_sessions" ADD COLUMN "contest_id" integer;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
UPDATE "game_sessions" SET "contest_id" = (SELECT id FROM contests WHERE slug = 'banco-do-brasil') WHERE "contest_id" IS NULL;
