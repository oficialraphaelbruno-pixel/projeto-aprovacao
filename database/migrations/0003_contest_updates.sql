CREATE TABLE "contest_updates" (
	"id" serial PRIMARY KEY NOT NULL,
	"contest_id" integer NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"source" text,
	"official" boolean DEFAULT false NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contests" ADD COLUMN "news_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "contest_updates" ADD CONSTRAINT "contest_updates_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "contest_updates_url_uq" ON "contest_updates" USING btree ("contest_id","url");--> statement-breakpoint
CREATE INDEX "contest_updates_recent_idx" ON "contest_updates" USING btree ("contest_id","published_at");