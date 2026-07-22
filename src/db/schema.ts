import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type { RestockNotificationPayload } from "@/lib/notifications/restock-notification";

export const catalogObservationStatuses = [
  "available",
  "sold_out",
  "unknown",
] as const;

export const catalogKnownStatuses = ["available", "sold_out"] as const;

export const stockEventTypes = ["restock", "sold_out"] as const;

export const productAvailabilityStatuses = [
  "available",
  "sold_out",
] as const;

export const notificationChannels = ["pushover"] as const;

export const notificationDeliveryStatuses = [
  "pending",
  "processing",
  "sent",
  "failed",
  "skipped",
] as const;

export const catalogObservationStatus = pgEnum(
  "catalog_observation_status",
  catalogObservationStatuses,
);

export const catalogKnownStatus = pgEnum(
  "catalog_known_status",
  catalogKnownStatuses,
);

export const stockEventType = pgEnum("stock_event_type", stockEventTypes);

export const productAvailabilityStatus = pgEnum(
  "product_availability_status",
  productAvailabilityStatuses,
);

export const notificationChannel = pgEnum(
  "notification_channel",
  notificationChannels,
);

export const notificationDeliveryStatus = pgEnum(
  "notification_delivery_status",
  notificationDeliveryStatuses,
);

export const catalogCheckRuns = pgTable(
  "catalog_check_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    checkedAt: timestamp("checked_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    status: catalogObservationStatus("status").notNull(),
    productCount: integer("product_count"),
    availableCount: integer("available_count"),
    soldOutCount: integer("sold_out_count"),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
  },
  (table) => [
    check(
      "catalog_check_runs_result_shape_check",
      sql`
        (
          ${table.status} = 'unknown'
          and ${table.productCount} is null
          and ${table.availableCount} is null
          and ${table.soldOutCount} is null
          and ${table.errorCode} is not null
        )
        or
        (
          ${table.status} = 'available'
          and ${table.productCount} > 0
          and ${table.availableCount} > 0
          and ${table.soldOutCount} >= 0
          and ${table.productCount} = ${table.availableCount} + ${table.soldOutCount}
          and ${table.errorCode} is null
          and ${table.errorMessage} is null
        )
        or
        (
          ${table.status} = 'sold_out'
          and ${table.productCount} > 0
          and ${table.availableCount} = 0
          and ${table.soldOutCount} = ${table.productCount}
          and ${table.errorCode} is null
          and ${table.errorMessage} is null
        )
      `,
    ),
    index("catalog_check_runs_checked_at_idx").on(table.checkedAt.desc()),
  ],
).enableRLS();

export const catalogProductStates = pgTable(
  "catalog_product_states",
  {
    productId: text("product_id").primaryKey(),
    name: text("name").notNull(),
    sourceUrl: text("source_url").notNull(),
    latestStatus: productAvailabilityStatus("latest_status").notNull(),
    latestCheckRunId: uuid("latest_check_run_id")
      .notNull()
      .references(() => catalogCheckRuns.id, { onDelete: "restrict" }),
    firstSeenAt: timestamp("first_seen_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    lastSeenAt: timestamp("last_seen_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    statusChangedAt: timestamp("status_changed_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    check(
      "catalog_product_states_identity_check",
      sql`
        length(trim(${table.productId})) > 0
        and length(trim(${table.name})) > 0
        and length(trim(${table.sourceUrl})) > 0
      `,
    ),
    check(
      "catalog_product_states_timestamps_check",
      sql`
        ${table.firstSeenAt} <= ${table.statusChangedAt}
        and ${table.statusChangedAt} <= ${table.lastSeenAt}
      `,
    ),
    uniqueIndex("catalog_product_states_source_url_unique").on(
      table.sourceUrl,
    ),
    index("catalog_product_states_latest_status_idx").on(
      table.latestStatus,
    ),
    index("catalog_product_states_last_seen_at_idx").on(
      table.lastSeenAt.desc(),
    ),
  ],
).enableRLS();

export const catalogState = pgTable(
  "catalog_state",
  {
    id: smallint("id").default(1).primaryKey(),
    latestObservation: catalogObservationStatus("latest_observation")
      .default("unknown")
      .notNull(),
    lastKnownStatus: catalogKnownStatus("last_known_status"),
    latestCheckRunId: uuid("latest_check_run_id").references(
      () => catalogCheckRuns.id,
      { onDelete: "restrict" },
    ),
    lastCheckedAt: timestamp("last_checked_at", {
      mode: "date",
      withTimezone: true,
    }),
    lastSuccessfulCheckAt: timestamp("last_successful_check_at", {
      mode: "date",
      withTimezone: true,
    }),
    updatedAt: timestamp("updated_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check("catalog_state_singleton_check", sql`${table.id} = 1`),
    check(
      "catalog_state_latest_check_consistency_check",
      sql`
        (${table.latestCheckRunId} is null and ${table.lastCheckedAt} is null)
        or
        (${table.latestCheckRunId} is not null and ${table.lastCheckedAt} is not null)
      `,
    ),
    check(
      "catalog_state_last_known_consistency_check",
      sql`
        (${table.lastKnownStatus} is null and ${table.lastSuccessfulCheckAt} is null)
        or
        (${table.lastKnownStatus} is not null and ${table.lastSuccessfulCheckAt} is not null)
      `,
    ),
  ],
).enableRLS();

export const stockEvents = pgTable(
  "stock_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    checkRunId: uuid("check_run_id")
      .notNull()
      .references(() => catalogCheckRuns.id, { onDelete: "restrict" }),
    eventType: stockEventType("event_type").notNull(),
    detectedAt: timestamp("detected_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    uniqueIndex("stock_events_check_run_id_unique").on(table.checkRunId),
    index("stock_events_event_type_detected_at_idx").on(
      table.eventType,
      table.detectedAt.desc(),
    ),
  ],
).enableRLS();

export const stockEventProducts = pgTable(
  "stock_event_products",
  {
    stockEventId: uuid("stock_event_id")
      .notNull()
      .references(() => stockEvents.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => catalogProductStates.productId, {
        onDelete: "restrict",
      }),
    productName: text("product_name").notNull(),
    sourceUrl: text("source_url").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.stockEventId, table.productId] }),
    check(
      "stock_event_products_snapshot_check",
      sql`
        length(trim(${table.productId})) > 0
        and length(trim(${table.productName})) > 0
        and length(trim(${table.sourceUrl})) > 0
      `,
    ),
    index("stock_event_products_product_id_idx").on(table.productId),
  ],
).enableRLS();

export const notificationDeliveries = pgTable(
  "notification_deliveries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stockEventId: uuid("stock_event_id")
      .notNull()
      .references(() => stockEvents.id, { onDelete: "cascade" }),
    channel: notificationChannel("channel").default("pushover").notNull(),
    status: notificationDeliveryStatus("status").notNull(),
    payload: jsonb("payload").$type<RestockNotificationPayload>(),
    attemptCount: integer("attempt_count").default(0).notNull(),
    lastAttemptedAt: timestamp("last_attempted_at", {
      mode: "date",
      withTimezone: true,
    }),
    nextAttemptAt: timestamp("next_attempt_at", {
      mode: "date",
      withTimezone: true,
    }),
    sentAt: timestamp("sent_at", {
      mode: "date",
      withTimezone: true,
    }),
    providerRequestId: text("provider_request_id"),
    lastErrorCode: text("last_error_code"),
    lastErrorMessage: text("last_error_message"),
    skipReason: text("skip_reason"),
    createdAt: timestamp("created_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("notification_deliveries_event_channel_unique").on(
      table.stockEventId,
      table.channel,
    ),
    index("notification_deliveries_dispatch_idx").on(
      table.channel,
      table.status,
      table.nextAttemptAt,
      table.createdAt,
    ),
    check(
      "notification_deliveries_attempt_count_check",
      sql`${table.attemptCount} >= 0`,
    ),
    check(
      "notification_deliveries_payload_check",
      sql`
        (
          ${table.status} = 'skipped'
          and ${table.payload} is null
          and ${table.skipReason} is not null
        )
        or
        (
          ${table.status} <> 'skipped'
          and ${table.payload} is not null
          and ${table.skipReason} is null
        )
      `,
    ),
    check(
      "notification_deliveries_sent_check",
      sql`
        (
          ${table.status} = 'sent'
          and ${table.sentAt} is not null
          and ${table.providerRequestId} is not null
        )
        or
        (
          ${table.status} <> 'sent'
          and ${table.sentAt} is null
          and ${table.providerRequestId} is null
        )
      `,
    ),
  ],
).enableRLS();

export type CatalogCheckRun = typeof catalogCheckRuns.$inferSelect;
export type NewCatalogCheckRun = typeof catalogCheckRuns.$inferInsert;
export type CatalogProductState = typeof catalogProductStates.$inferSelect;
export type NewCatalogProductState = typeof catalogProductStates.$inferInsert;
export type CatalogState = typeof catalogState.$inferSelect;
export type NewCatalogState = typeof catalogState.$inferInsert;
export type StockEvent = typeof stockEvents.$inferSelect;
export type NewStockEvent = typeof stockEvents.$inferInsert;
export type StockEventProduct = typeof stockEventProducts.$inferSelect;
export type NewStockEventProduct = typeof stockEventProducts.$inferInsert;
export type NotificationDelivery = typeof notificationDeliveries.$inferSelect;
export type NewNotificationDelivery =
  typeof notificationDeliveries.$inferInsert;
