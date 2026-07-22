CREATE TYPE "public"."notification_channel" AS ENUM('pushover');--> statement-breakpoint
CREATE TYPE "public"."notification_delivery_status" AS ENUM('pending', 'processing', 'sent', 'failed', 'skipped');--> statement-breakpoint
CREATE TABLE "notification_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stock_event_id" uuid NOT NULL,
	"channel" "notification_channel" DEFAULT 'pushover' NOT NULL,
	"status" "notification_delivery_status" NOT NULL,
	"payload" jsonb,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"last_attempted_at" timestamp with time zone,
	"next_attempt_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"provider_request_id" text,
	"last_error_code" text,
	"last_error_message" text,
	"skip_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_deliveries_attempt_count_check" CHECK ("notification_deliveries"."attempt_count" >= 0),
	CONSTRAINT "notification_deliveries_payload_check" CHECK (
        (
          "notification_deliveries"."status" = 'skipped'
          and "notification_deliveries"."payload" is null
          and "notification_deliveries"."skip_reason" is not null
        )
        or
        (
          "notification_deliveries"."status" <> 'skipped'
          and "notification_deliveries"."payload" is not null
          and "notification_deliveries"."skip_reason" is null
        )
      ),
	CONSTRAINT "notification_deliveries_sent_check" CHECK (
        (
          "notification_deliveries"."status" = 'sent'
          and "notification_deliveries"."sent_at" is not null
          and "notification_deliveries"."provider_request_id" is not null
        )
        or
        (
          "notification_deliveries"."status" <> 'sent'
          and "notification_deliveries"."sent_at" is null
          and "notification_deliveries"."provider_request_id" is null
        )
      )
);
--> statement-breakpoint
ALTER TABLE "notification_deliveries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_stock_event_id_stock_events_id_fk" FOREIGN KEY ("stock_event_id") REFERENCES "public"."stock_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "notification_deliveries_event_channel_unique" ON "notification_deliveries" USING btree ("stock_event_id","channel");--> statement-breakpoint
CREATE INDEX "notification_deliveries_dispatch_idx" ON "notification_deliveries" USING btree ("channel","status","next_attempt_at","created_at");