CREATE TABLE "stock_event_products" (
	"stock_event_id" uuid NOT NULL,
	"product_id" text NOT NULL,
	"product_name" text NOT NULL,
	"source_url" text NOT NULL,
	CONSTRAINT "stock_event_products_stock_event_id_product_id_pk" PRIMARY KEY("stock_event_id","product_id"),
	CONSTRAINT "stock_event_products_snapshot_check" CHECK (
        length(trim("stock_event_products"."product_id")) > 0
        and length(trim("stock_event_products"."product_name")) > 0
        and length(trim("stock_event_products"."source_url")) > 0
      )
);
--> statement-breakpoint
ALTER TABLE "stock_event_products" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "stock_event_products" ADD CONSTRAINT "stock_event_products_stock_event_id_stock_events_id_fk" FOREIGN KEY ("stock_event_id") REFERENCES "public"."stock_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_event_products" ADD CONSTRAINT "stock_event_products_product_id_catalog_product_states_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."catalog_product_states"("product_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "stock_event_products_product_id_idx" ON "stock_event_products" USING btree ("product_id");