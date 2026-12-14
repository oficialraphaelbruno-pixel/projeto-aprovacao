CREATE TABLE "user_access" (
	"email" text PRIMARY KEY NOT NULL,
	"name" text,
	"auth_user_id" text,
	"contests" text[],
	"ai_monthly_limit_brl" numeric(10, 2),
	"status" text DEFAULT 'active' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
