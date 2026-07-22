import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { MatchaMonDatabase } from "@/db/client";
import { dispatchPendingPushoverNotifications } from "@/db/notification-deliveries";
import { PushoverDeliveryError } from "@/lib/notifications/pushover";

const now = new Date("2026-07-22T07:30:00.000Z");
const configuration = {
  appToken: "app-token",
  userKey: "user-key",
};
const delivery = {
  id: "delivery-id",
  stockEventId: "stock-event-id",
  channel: "pushover" as const,
  status: "pending" as const,
  payload: {
    catalogUrl: "https://example.com/catalog",
    products: [
      {
        id: "kinrin",
        name: "Kinrin",
        sourceUrl: "https://example.com/products/kinrin",
      },
    ],
  },
  attemptCount: 0,
  lastAttemptedAt: null,
  nextAttemptAt: null,
  sentAt: null,
  providerRequestId: null,
  lastErrorCode: null,
  lastErrorMessage: null,
  skipReason: null,
  createdAt: now,
  updatedAt: now,
};

function createDatabaseDouble() {
  let selectCount = 0;
  const forUpdate = vi.fn(async () => {
    selectCount += 1;
    return selectCount === 1 ? [delivery] : [];
  });
  const claimReturning = vi.fn(async () => [
    {
      ...delivery,
      status: "processing" as const,
      attemptCount: 1,
      lastAttemptedAt: now,
    },
  ]);
  const claimSet = vi.fn(() => ({
    where: vi.fn(() => ({ returning: claimReturning })),
  }));
  const transactionClient = {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          orderBy: vi.fn(() => ({
            limit: vi.fn(() => ({ for: forUpdate })),
          })),
        })),
      })),
    })),
    update: vi.fn(() => ({ set: claimSet })),
  };
  const finalReturning = vi.fn(async () => [{ id: delivery.id }]);
  const finalWhere = vi.fn(() => ({ returning: finalReturning }));
  const finalSet = vi.fn(() => ({ where: finalWhere }));
  const database = {
    transaction: vi.fn(
      async (callback: (client: typeof transactionClient) => unknown) =>
        callback(transactionClient),
    ),
    update: vi.fn(() => ({ set: finalSet })),
  } as unknown as MatchaMonDatabase;

  return { database, finalSet };
}

describe("Pushover delivery dispatcher", () => {
  it("does not claim queued work before Pushover is configured", async () => {
    await expect(
      dispatchPendingPushoverNotifications({ configuration: null }),
    ).resolves.toEqual({
      status: "not_configured",
      attempted: 0,
      sent: 0,
      failed: 0,
    });
  });

  it("claims and marks an accepted notification as sent", async () => {
    const { database, finalSet } = createDatabaseDouble();
    const send = vi.fn(async () => ({
      providerRequestId: "provider-request-id",
    }));

    await expect(
      dispatchPendingPushoverNotifications({
        database,
        configuration,
        now: () => now,
        send,
      }),
    ).resolves.toEqual({
      status: "sent",
      attempted: 1,
      sent: 1,
      failed: 0,
    });

    expect(send).toHaveBeenCalledWith(delivery.payload, configuration);
    expect(finalSet).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "sent",
        sentAt: now,
        providerRequestId: "provider-request-id",
      }),
    );
  });

  it("records a retry time after a temporary provider failure", async () => {
    const { database, finalSet } = createDatabaseDouble();
    const send = vi.fn(async () => {
      throw new PushoverDeliveryError("Temporary provider failure.", {
        code: "request_failed",
        retryable: true,
      });
    });

    await expect(
      dispatchPendingPushoverNotifications({
        database,
        configuration,
        now: () => now,
        send,
      }),
    ).resolves.toEqual({
      status: "failed",
      attempted: 1,
      sent: 0,
      failed: 1,
    });

    expect(finalSet).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "failed",
        nextAttemptAt: new Date("2026-07-22T07:45:00.000Z"),
        lastErrorCode: "request_failed",
        lastErrorMessage: "Temporary provider failure.",
      }),
    );
  });
});
