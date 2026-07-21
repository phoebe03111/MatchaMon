CREATE TYPE "public"."product_availability_status" AS ENUM('available', 'sold_out');--> statement-breakpoint
CREATE TABLE "catalog_product_states" (
	"product_id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"source_url" text NOT NULL,
	"latest_status" "product_availability_status" NOT NULL,
	"latest_check_run_id" uuid NOT NULL,
	"first_seen_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone NOT NULL,
	"status_changed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "catalog_product_states_identity_check" CHECK (
        length(trim("catalog_product_states"."product_id")) > 0
        and length(trim("catalog_product_states"."name")) > 0
        and length(trim("catalog_product_states"."source_url")) > 0
      ),
	CONSTRAINT "catalog_product_states_timestamps_check" CHECK (
        "catalog_product_states"."first_seen_at" <= "catalog_product_states"."status_changed_at"
        and "catalog_product_states"."status_changed_at" <= "catalog_product_states"."last_seen_at"
      )
);
--> statement-breakpoint
ALTER TABLE "catalog_product_states" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "catalog_product_states" ADD CONSTRAINT "catalog_product_states_latest_check_run_id_catalog_check_runs_id_fk" FOREIGN KEY ("latest_check_run_id") REFERENCES "public"."catalog_check_runs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_product_states_source_url_unique" ON "catalog_product_states" USING btree ("source_url");--> statement-breakpoint
CREATE INDEX "catalog_product_states_latest_status_idx" ON "catalog_product_states" USING btree ("latest_status");--> statement-breakpoint
CREATE INDEX "catalog_product_states_last_seen_at_idx" ON "catalog_product_states" USING btree ("last_seen_at" DESC NULLS LAST);
