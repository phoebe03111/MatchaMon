import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  formatPushoverRestockMessage,
  getPushoverConfiguration,
  PushoverDeliveryError,
  sendPushoverRestockNotification,
} from "@/lib/notifications/pushover";

const configuration = {
  appToken: "app-token",
  userKey: "user-key",
};
const oneProductPayload = {
  catalogUrl: "https://example.com/catalog",
  products: [
    {
      id: "kinrin",
      name: "Kinrin",
      sourceUrl: "https://example.com/products/kinrin",
    },
  ],
};

describe("Pushover notifications", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("only loads a complete server-side configuration", () => {
    vi.stubEnv("PUSHOVER_APP_TOKEN", " app-token ");
    vi.stubEnv("PUSHOVER_USER_KEY", " user-key ");

    expect(getPushoverConfiguration()).toEqual(configuration);

    vi.stubEnv("PUSHOVER_USER_KEY", "");
    expect(getPushoverConfiguration()).toBeNull();
  });

  it("links a single-product alert directly to that product", () => {
    expect(formatPushoverRestockMessage(oneProductPayload)).toEqual({
      title: "🍵 MatchaMon restock alert",
      message:
        "Kinrin is back in stock. Tap to shop before it disappears.",
      url: "https://example.com/products/kinrin",
      urlTitle: "Shop Kinrin",
    });
  });

  it("links a multi-product alert to the catalog", () => {
    expect(
      formatPushoverRestockMessage({
        ...oneProductPayload,
        products: [
          ...oneProductPayload.products,
          {
            id: "choan",
            name: "Choan",
            sourceUrl: "https://example.com/products/choan",
          },
        ],
      }),
    ).toMatchObject({
      message:
        "Kinrin and Choan are back in stock. Tap to shop before they disappear.",
      url: "https://example.com/catalog",
      urlTitle: "Open the Marukyu catalog",
    });
  });

  it("sends the expected form-encoded Pushover request", async () => {
    const fetchMock = vi.fn(
      async (input: string | URL | Request, init?: RequestInit) => {
        void input;
        void init;
        return Response.json({ status: 1, request: "provider-request-id" });
      },
    );

    await expect(
      sendPushoverRestockNotification(
        oneProductPayload,
        configuration,
        fetchMock,
      ),
    ).resolves.toEqual({ providerRequestId: "provider-request-id" });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    const body = init?.body as URLSearchParams;

    expect(url).toBe("https://api.pushover.net/1/messages.json");
    expect(init).toMatchObject({
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    expect(Object.fromEntries(body)).toEqual({
      token: "app-token",
      user: "user-key",
      title: "🍵 MatchaMon restock alert",
      message:
        "Kinrin is back in stock. Tap to shop before it disappears.",
      url: "https://example.com/products/kinrin",
      url_title: "Shop Kinrin",
    });
  });

  it("marks server failures as retryable without exposing credentials", async () => {
    const fetchMock = vi.fn(
      async (input: string | URL | Request, init?: RequestInit) => {
        void input;
        void init;
        return Response.json(
          { status: 0, errors: ["Pushover is temporarily unavailable."] },
          { status: 503 },
        );
      },
    );

    const request = sendPushoverRestockNotification(
      oneProductPayload,
      configuration,
      fetchMock,
    );

    await expect(request).rejects.toMatchObject({
      code: "request_rejected",
      retryable: true,
    } satisfies Partial<PushoverDeliveryError>);
    await expect(request).rejects.not.toThrow("app-token");
  });
});
