import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkMarukyuKoyamaenCatalog,
  MarukyuKoyamaenCatalogError,
} from "@/lib/catalog/marukyu-koyamaen-catalog";

vi.mock("@/lib/catalog/marukyu-koyamaen-catalog", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@/lib/catalog/marukyu-koyamaen-catalog")
    >();

  return {
    ...actual,
    checkMarukyuKoyamaenCatalog: vi.fn(),
  };
});

import { POST } from "@/app/api/monitor/check/route";

const checkCatalogMock = vi.mocked(checkMarukyuKoyamaenCatalog);
const endpointUrl = "http://localhost/api/monitor/check";

function createRequest(secret?: string) {
  return new Request(endpointUrl, {
    method: "POST",
    headers: secret ? { Authorization: `Bearer ${secret}` } : undefined,
  });
}

describe("POST /api/monitor/check", () => {
  beforeEach(() => {
    checkCatalogMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("stays unavailable when MONITOR_SECRET is not configured", async () => {
    vi.stubEnv("MONITOR_SECRET", "");

    const response = await POST(createRequest());

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "monitor_not_configured" },
    });
    expect(checkCatalogMock).not.toHaveBeenCalled();
  });

  it("rejects a request without the configured bearer secret", async () => {
    vi.stubEnv("MONITOR_SECRET", "test-monitor-secret");

    const response = await POST(createRequest("wrong-secret"));

    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe("Bearer");
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "unauthorized" },
    });
    expect(checkCatalogMock).not.toHaveBeenCalled();
  });

  it("returns the aggregate catalog result for an authorized request", async () => {
    vi.stubEnv("MONITOR_SECRET", "test-monitor-secret");
    checkCatalogMock.mockResolvedValue({
      catalogUrl:
        "https://www.marukyu-koyamaen.co.jp/english/shop/products/catalog/matcha/principal",
      checkedAt: "2026-07-16T22:00:00.000Z",
      productCount: 11,
      availableCount: 0,
      soldOutCount: 11,
      anythingAvailable: false,
    });

    const response = await POST(createRequest("test-monitor-secret"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      result: {
        productCount: 11,
        availableCount: 0,
        anythingAvailable: false,
      },
    });
    expect(checkCatalogMock).toHaveBeenCalledOnce();
  });

  it("reports a Cloudflare challenge as a blocked source", async () => {
    vi.stubEnv("MONITOR_SECRET", "test-monitor-secret");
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
  });
});
