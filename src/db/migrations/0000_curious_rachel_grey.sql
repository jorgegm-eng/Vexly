CREATE TYPE "public"."day_status" AS ENUM('pending', 'in_progress', 'completed');--> statement-breakpoint
CREATE TYPE "public"."document_status" AS ENUM('uploading', 'processing', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."mission_status" AS ENUM('pending', 'completed');--> statement-breakpoint
CREATE TYPE "public"."mission_type" AS ENUM('complete_tasks', 'review_cards', 'complete_plan_day', 'review_summary');--> statement-breakpoint
CREATE TYPE "public"."plan_difficulty" AS ENUM('beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."plan_granularity" AS ENUM('day', 'week');--> statement-breakpoint
CREATE TYPE "public"."plan_status" AS ENUM('active', 'completed', 'paused', 'archived');--> statement-breakpoint
CREATE TYPE "public"."summary_length" AS ENUM('brief', 'medium', 'detailed');--> statement-breakpoint
CREATE TYPE "public"."task_status" AS ENUM('pending', 'completed', 'needs_review');--> statement-breakpoint
CREATE TYPE "public"."task_type" AS ENUM('flashcard', 'short_answer', 'true_false', 'multiple_choice');--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"display_name" text,
	"avatar_url" text,
	"timezone" text DEFAULT 'Europe/Madrid' NOT NULL,
	"daily_goal_tasks" integer DEFAULT 5 NOT NULL,
	"current_streak" integer DEFAULT 0 NOT NULL,
	"longest_streak" integer DEFAULT 0 NOT NULL,
	"last_completed_date" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"order_index" integer NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"page_start" integer,
	"page_end" integer,
	"estimated_minutes" integer DEFAULT 15 NOT NULL,
	"key_concepts" text[] DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"file_name" text NOT NULL,
	"storage_path" text NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"page_count" integer,
	"extracted_text" text,
	"status" "document_status" DEFAULT 'uploading' NOT NULL,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "summaries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"section_id" uuid,
	"title" text NOT NULL,
	"content_markdown" text NOT NULL,
	"length_preset" "summary_length" DEFAULT 'medium' NOT NULL,
	"plan_granularity" "plan_granularity" DEFAULT 'day' NOT NULL,
	"scheduled_date" date,
	"scheduled_week" integer,
	"scheduled_week_start" date,
	"is_reviewed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_plan_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"day_number" integer NOT NULL,
	"scheduled_date" date NOT NULL,
	"focus_title" text NOT NULL,
	"estimated_minutes" integer DEFAULT 20 NOT NULL,
	"status" "day_status" DEFAULT 'pending' NOT NULL,
	"tasks_generated" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"difficulty" "plan_difficulty" DEFAULT 'intermediate' NOT NULL,
	"start_date" date NOT NULL,
	"target_end_date" date NOT NULL,
	"total_estimated_minutes" integer NOT NULL,
	"status" "plan_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_day_id" uuid NOT NULL,
	"section_id" uuid,
	"order_index" integer NOT NULL,
	"task_type" "task_type" NOT NULL,
	"payload" jsonb NOT NULL,
	"status" "task_status" DEFAULT 'pending' NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "task_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"user_answer" jsonb NOT NULL,
	"is_correct" boolean NOT NULL,
	"score" integer,
	"ai_feedback" text,
	"duration_seconds" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_missions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"mission_date" date NOT NULL,
	"title" text NOT NULL,
	"mission_type" "mission_type" DEFAULT 'complete_tasks' NOT NULL,
	"target_count" integer DEFAULT 5 NOT NULL,
	"current_count" integer DEFAULT 0 NOT NULL,
	"status" "mission_status" DEFAULT 'pending' NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "streak_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"activity_date" date NOT NULL,
	"mission_completed" boolean DEFAULT false NOT NULL,
	"tasks_completed" integer DEFAULT 0 NOT NULL,
	"study_minutes" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "document_sections" ADD CONSTRAINT "document_sections_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "summaries" ADD CONSTRAINT "summaries_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "summaries" ADD CONSTRAINT "summaries_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "summaries" ADD CONSTRAINT "summaries_section_id_document_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."document_sections"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plan_days" ADD CONSTRAINT "study_plan_days_plan_id_study_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."study_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plans" ADD CONSTRAINT "study_plans_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plans" ADD CONSTRAINT "study_plans_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_plan_day_id_study_plan_days_id_fk" FOREIGN KEY ("plan_day_id") REFERENCES "public"."study_plan_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_section_id_document_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."document_sections"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_attempts" ADD CONSTRAINT "task_attempts_task_id_study_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."study_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_attempts" ADD CONSTRAINT "task_attempts_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_missions" ADD CONSTRAINT "daily_missions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "streak_logs" ADD CONSTRAINT "streak_logs_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_sections_doc_order" ON "document_sections" USING btree ("document_id","order_index");--> statement-breakpoint
CREATE INDEX "idx_documents_user_created" ON "documents" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_summaries_user_schedule" ON "summaries" USING btree ("user_id","scheduled_date");--> statement-breakpoint
CREATE INDEX "idx_plan_days_plan_date" ON "study_plan_days" USING btree ("plan_id","scheduled_date");--> statement-breakpoint
CREATE INDEX "idx_plans_user_status" ON "study_plans" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "idx_tasks_day_order" ON "study_tasks" USING btree ("plan_day_id","order_index");--> statement-breakpoint
CREATE INDEX "idx_attempts_task_created" ON "task_attempts" USING btree ("task_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_missions_user_date" ON "daily_missions" USING btree ("user_id","mission_date");--> statement-breakpoint
CREATE INDEX "idx_missions_user_date" ON "daily_missions" USING btree ("user_id","mission_date");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_streak_logs_user_date" ON "streak_logs" USING btree ("user_id","activity_date");--> statement-breakpoint
CREATE INDEX "idx_streak_logs_user_date" ON "streak_logs" USING btree ("user_id","activity_date");