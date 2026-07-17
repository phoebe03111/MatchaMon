CREATE TYPE "public"."catalog_known_status" AS ENUM('available', 'sold_out');--> statement-breakpoint
CREATE TYPE "public"."catalog_observation_status" AS ENUM('available', 'sold_out', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."stock_event_type" AS ENUM('restock', 'sold_out');--> statement-breakpoint
CREATE TABLE "catalog_check_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "catalog_observation_status" NOT NULL,
	"product_count" integer,
	"available_count" integer,
	"sold_out_count" integer,
	"error_code" text,
	"error_message" text,
	CONSTRAINT "catalog_check_runs_result_shape_check" CHECK (
        (
          "catalog_check_runs"."status" = 'unknown'
          and "catalog_check_runs"."product_count" is null
          and "catalog_check_runs"."available_count" is null
          and "catalog_check_runs"."sold_out_count" is null
          and "catalog_check_runs"."error_code" is not null
        )
        or
        (
          "catalog_check_runs"."status" = 'available'
          and "catalog_check_runs"."product_count" > 0
          and "catalog_check_runs"."available_count" > 0
          and "catalog_check_runs"."sold_out_count" >= 0
          and "catalog_check_runs"."product_count" = "catalog_check_runs"."available_count" + "catalog_check_runs"."sold_out_count"
          and "catalog_check_runs"."error_code" is null
          and "catalog_check_runs"."error_message" is null
        )
        or
        (
          "catalog_check_runs"."status" = 'sold_out'
          and "catalog_check_runs"."product_count" > 0
          and "catalog_check_runs"."available_count" = 0
          and "catalog_check_runs"."sold_out_count" = "catalog_check_runs"."product_count"
          and "catalog_check_runs"."error_code" is null
          and "catalog_check_runs"."error_message" is null
        )
      )
);
--> statement-breakpoint
ALTER TABLE "catalog_check_runs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "catalog_state" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"latest_observation" "catalog_observation_status" DEFAULT 'unknown' NOT NULL,
	"last_known_status" "catalog_known_status",
	"latest_check_run_id" uuid,
	"last_checked_at" timestamp with time zone,
	"last_successful_check_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_state_singleton_check" CHECK ("catalog_state"."id" = 1),
	CONSTRAINT "catalog_state_latest_check_consistency_check" CHECK (
        ("catalog_state"."latest_check_run_id" is null and "catalog_state"."last_checked_at" is null)
        or
        ("catalog_state"."latest_check_run_id" is not null and "catalog_state"."last_checked_at" is not null)
      ),
	CONSTRAINT "catalog_state_last_known_consistency_check" CHECK (
        ("catalog_state"."last_known_status" is null and "catalog_state"."last_successful_check_at" is null)
        or
        ("catalog_state"."last_known_status" is not null and "catalog_state"."last_successful_check_at" is not null)
      )
);
--> statement-breakpoint
ALTER TABLE "catalog_state" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "stock_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"check_run_id" uuid NOT NULL,
	"event_type" "stock_event_type" NOT NULL,
	"detected_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "stock_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "catalog_state" ADD CONSTRAINT "catalog_state_latest_check_run_id_catalog_check_runs_id_fk" FOREIGN KEY ("latest_check_run_id") REFERENCES "public"."catalog_check_runs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_events" ADD CONSTRAINT "stock_events_check_run_id_catalog_check_runs_id_fk" FOREIGN KEY ("check_run_id") REFERENCES "public"."catalog_check_runs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "catalog_check_runs_checked_at_idx" ON "catalog_check_runs" USING btree ("checked_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "stock_events_check_run_id_unique" ON "stock_events" USING btree ("check_run_id");--> statement-breakpoint
CREATE INDEX "stock_events_event_type_detected_at_idx" ON "stock_events" USING btree ("event_type","detected_at" DESC NULLS LAST);