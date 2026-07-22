import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  persistCatalogCheckFailure,
  persistCatalogCheckSuccess,
} from "@/db/catalog-monitor";
import { dispatchPendingPushoverNotifications } from "@/db/notification-deliveries";
import { checkMarukyuKoyamaenCatalogWithBrowserless } from "@/lib/catalog/browserless-marukyu-koyamaen-catalog";
import {
  MarukyuKoyamaenCatalogError,
} from "@/lib/catalog/marukyu-koyamaen-catalog";

vi.mock("@/lib/catalog/browserless-marukyu-koyamaen-catalog", () => {
  return {
    checkMarukyuKoyamaenCatalogWithBrowserless: vi.fn(),
  };
});

vi.mock("@/db/catalog-monitor", () => {
  return {
    persistCatalogCheckFailure: vi.fn(),
    persistCatalogCheckSuccess: vi.fn(),
  };
});

vi.mock("@/db/notification-deliveries", () => {
  return {
    dispatchPendingPushoverNotifications: vi.fn(),
  };
});

import { POST } from "@/app/api/monitor/check/route";

const checkCatalogMock = vi.mocked(
  checkMarukyuKoyamaenCatalogWithBrowserless,
);
const persistFailureMock = vi.mocked(persistCatalogCheckFailure);
const persistSuccessMock = vi.mocked(persistCatalogCheckSuccess);
const dispatchNotificationsMock = vi.mocked(
  dispatchPendingPushoverNotifications,
);
const endpointUrl = "http://localhost/api/monitor/check";
const successfulCatalogResult = {
  catalogUrl:
    "https://www.marukyu-koyamaen.co.jp/english/shop/products/catalog/matcha/principal",
  checkedAt: "2026-07-16T22:00:00.000Z",
  productCount: 2,
  availableCount: 1,
  soldOutCount: 1,
  anythingAvailable: true,
  products: [
    {
      id: "1111020c1",
      name: "Tenju",
      sourceUrl:
        "https://www.marukyu-koyamaen.co.jp/english/shop/products/1111020c1",
      status: "sold_out" as const,
    },
    {
      id: "1151020c1",
      name: "Kinrin",
      sourceUrl:
        "https://www.marukyu-koyamaen.co.jp/english/shop/products/1151020c1",
      status: "available" as const,
    },
  ],
} as const;

function createRequest(secret?: string) {
  return new Request(endpointUrl, {
    method: "POST",
    headers: secret ? { Authorization: `Bearer ${secret}` } : undefined,
  });
}

function configureMonitor() {
  vi.stubEnv("MONITOR_SECRET", "test-monitor-secret");
  vi.stubEnv("BROWSERLESS_API_TOKEN", "test-browserless-token");
  vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost:5432/test");
}

describe("POST /api/monitor/check", () => {
  beforeEach(() => {
    checkCatalogMock.mockReset();
    persistFailureMock.mockReset();
    persistSuccessMock.mockReset();
    dispatchNotificationsMock.mockReset();
    persistSuccessMock.mockResolvedValue({
      checkRunId: "check-run-id",
      eventId: null,
      eventType: null,
      restockedProducts: [],
      notificationDelivery: null,
    });
    dispatchNotificationsMock.mockResolvedValue({
      status: "idle",
      attempted: 0,
      sent: 0,
      failed: 0,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("stays unavailable when MONITOR_SECRET is not configured", async () => {
    vi.stubEnv("MONITOR_SECRET", "");
    vi.stubEnv("BROWSERLESS_API_TOKEN", "test-browserless-token");

    const response = await POST(createRequest());

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "monitor_not_configured" },
    });
    expect(checkCatalogMock).not.toHaveBeenCalled();
  });

  it("stays unavailable when BROWSERLESS_API_TOKEN is not configured", async () => {
    vi.stubEnv("MONITOR_SECRET", "test-monitor-secret");
    vi.stubEnv("BROWSERLESS_API_TOKEN", "");

    const response = await POST(createRequest("test-monitor-secret"));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "monitor_not_configured" },
    });
    expect(checkCatalogMock).not.toHaveBeenCalled();
  });

  it("stays unavailable when DATABASE_URL is not configured", async () => {
    vi.stubEnv("MONITOR_SECRET", "test-monitor-secret");
    vi.stubEnv("BROWSERLESS_API_TOKEN", "test-browserless-token");
    vi.stubEnv("DATABASE_URL", "");

    const response = await POST(createRequest("test-monitor-secret"));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "monitor_not_configured" },
    });
    expect(checkCatalogMock).not.toHaveBeenCalled();
  });

  it("rejects a request without the configured bearer secret", async () => {
    configureMonitor();

    const response = await POST(createRequest("wrong-secret"));

    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe("Bearer");
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "unauthorized" },
    });
    expect(checkCatalogMock).not.toHaveBeenCalled();
  });

  it("returns the catalog result with product snapshots for an authorized request", async () => {
    configureMonitor();
    checkCatalogMock.mockResolvedValue(successfulCatalogResult);

    const response = await POST(createRequest("test-monitor-secret"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      result: {
        productCount: 2,
        availableCount: 1,
        anythingAvailable: true,
        products: [
          { id: "1111020c1", status: "sold_out" },
          { id: "1151020c1", status: "available" },
        ],
      },
      notification: {
        queued: null,
        status: "idle",
        attempted: 0,
      },
    });
    expect(checkCatalogMock).toHaveBeenCalledOnce();
    expect(checkCatalogMock).toHaveBeenCalledWith({
      apiToken: "test-browserless-token",
    });
    expect(persistSuccessMock).toHaveBeenCalledWith(successfulCatalogResult);
    expect(dispatchNotificationsMock).toHaveBeenCalledOnce();
  });

  it("reports a Cloudflare challenge as a blocked source", async () => {
    configureMonitor();
    checkCatalogMock.mockRejectedValue(
      new MarukyuKoyamaenCatalogError("Blocked by Cloudflare.", {
        code: "cloudflare_challenge",
      }),
    );

    const response = await POST(createRequest("test-monitor-secret"));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "source_blocked" },
    });
    expect(persistFailureMock).toHaveBeenCalledWith({
      checkedAt: expect.any(Date),
      errorCode: "cloudflare_challenge",
      errorMessage: "Blocked by Cloudflare.",
    });
  });

  it("reports a Browserless failure without exposing provider details", async () => {
    configureMonitor();
    checkCatalogMock.mockRejectedValue(
      new MarukyuKoyamaenCatalogError("Provider failure details.", {
        code: "browser_service_unavailable",
      }),
    );

    const response = await POST(createRequest("test-monitor-secret"));

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: {
        code: "browser_unavailable",
        message: "The remote browser service is unavailable.",
      },
    });
    expect(persistFailureMock).toHaveBeenCalledWith({
      checkedAt: expect.any(Date),
      errorCode: "browser_service_unavailable",
      errorMessage: "Provider failure details.",
    });
  });

  it("does not report success when the catalog result cannot be persisted", async () => {
    configureMonitor();
    checkCatalogMock.mockResolvedValue({
      catalogUrl: "https://example.com/catalog",
      checkedAt: successfulCatalogResult.checkedAt,
      productCount: successfulCatalogResult.productCount,
      availableCount: successfulCatalogResult.availableCount,
      soldOutCount: successfulCatalogResult.soldOutCount,
      anythingAvailable: successfulCatalogResult.anythingAvailable,
      products: successfulCatalogResult.products,
    });
    persistSuccessMock.mockRejectedValue(new Error("Database unavailable."));
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    const response = await POST(createRequest("test-monitor-secret"));

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: {
        code: "persistence_failed",
        message: "The catalog result could not be saved.",
      },
    });
    expect(consoleError).toHaveBeenCalledOnce();
    expect(dispatchNotificationsMock).not.toHaveBeenCalled();
  });

  it("keeps the saved catalog result visible when Pushover fails", async () => {
    configureMonitor();
    checkCatalogMock.mockResolvedValue(successfulCatalogResult);
    dispatchNotificationsMock.mockResolvedValue({
      status: "failed",
      attempted: 1,
      sent: 0,
      failed: 1,
    });

    const response = await POST(createRequest("test-monitor-secret"));

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      result: { checkedAt: successfulCatalogResult.checkedAt },
      error: { code: "notification_failed" },
    });
    expect(persistSuccessMock).toHaveBeenCalledOnce();
  });
});
