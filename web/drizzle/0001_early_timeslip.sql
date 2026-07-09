CREATE TYPE "public"."season" AS ENUM('spring', 'summer', 'autumn', 'winter');--> statement-breakpoint
CREATE TYPE "public"."task_status" AS ENUM('pending', 'processing', 'succeeded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."undertone" AS ENUM('warm', 'cool', 'neutral');--> statement-breakpoint
CREATE TABLE "color_analyses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"client_request_id" uuid NOT NULL,
	"selfie_image_key" text NOT NULL,
	"selfie_image_hash" text NOT NULL,
	"status" "task_status" DEFAULT 'pending' NOT NULL,
	"youcam_task_id" text,
	"youcam_raw_result" jsonb,
	"detected_skin_tone_hex" text,
	"detected_eye_color_hex" text,
	"detected_hair_color_hex" text,
	"detected_lip_color_hex" text,
	"detected_undertone" "undertone",
	"undertone_confidence" real,
	"season" "season",
	"contrast_score" real,
	"sub_season" text,
	"recommended_palette" jsonb,
	"complementary_palette" jsonb,
	"avoid_palette" jsonb,
	"algorithm_version" text,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "credit_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"feature" text NOT NULL,
	"youcam_task_id" text NOT NULL,
	"credits_cost" integer,
	"called_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "color_analyses" ADD CONSTRAINT "color_analyses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "color_analyses_client_request_id_idx" ON "color_analyses" USING btree ("client_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "color_analyses_user_selfie_hash_idx" ON "color_analyses" USING btree ("user_id","selfie_image_hash");