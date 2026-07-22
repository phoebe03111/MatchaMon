import "server-only";

import type { RestockNotificationPayload } from "@/lib/notifications/restock-notification";

const PUSHOVER_MESSAGES_URL = "https://api.pushover.net/1/messages.json";
const PUSHOVER_REQUEST_TIMEOUT_MS = 10_000;

export type PushoverConfiguration = Readonly<{
  appToken: string;
  userKey: string;
}>;

export type PushoverMessage = Readonly<{
  title: string;
  message: string;
  url: string;
  urlTitle: string;
}>;

export class PushoverDeliveryError extends Error {
  readonly code: "request_failed" | "request_rejected" | "invalid_response";
  readonly retryable: boolean;

  constructor(
    message: string,
    options: Readonly<{
      code: PushoverDeliveryError["code"];
      retryable: boolean;
      cause?: unknown;
    }>,
  ) {
    super(message, { cause: options.cause });
    this.name = "PushoverDeliveryError";
    this.code = options.code;
    this.retryable = options.retryable;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getPushoverErrorMessage(body: unknown) {
  if (!isRecord(body) || !Array.isArray(body.errors)) {
    return "Pushover rejected the notification.";
  }

  const errors = body.errors.filter(
    (error): error is string => typeof error === "string",
  );

  return errors.length > 0
    ? errors.join(" ").slice(0, 500)
    : "Pushover rejected the notification.";
}

export function getPushoverConfiguration(): PushoverConfiguration | null {
  const appToken = process.env.PUSHOVER_APP_TOKEN?.trim();
  const userKey = process.env.PUSHOVER_USER_KEY?.trim();

  return appToken && userKey ? { appToken, userKey } : null;
}

export function formatPushoverRestockMessage(
  payload: RestockNotificationPayload,
): PushoverMessage {
  const productNames = payload.products.map((product) => product.name);
  const names = new Intl.ListFormat("en", {
    style: "long",
    type: "conjunction",
  }).format(productNames);
  const oneProduct = payload.products.length === 1;

  return {
    title: "🍵 MatchaMon restock alert",
    message: `${names} ${oneProduct ? "is" : "are"} back in stock. Tap to shop before ${oneProduct ? "it disappears" : "they disappear"}.`,
    url: oneProduct ? payload.products[0].sourceUrl : payload.catalogUrl,
    urlTitle: oneProduct
      ? `Shop ${payload.products[0].name}`.slice(0, 100)
      : "Open the Marukyu catalog",
  };
}

export async function sendPushoverRestockNotification(
  payload: RestockNotificationPayload,
  configuration: PushoverConfiguration,
  fetchImplementation: typeof fetch = fetch,
) {
  const message = formatPushoverRestockMessage(payload);
  const body = new URLSearchParams({
    token: configuration.appToken,
    user: configuration.userKey,
    title: message.title,
    message: message.message,
    url: message.url,
    url_title: message.urlTitle,
  });
  let response: Response;

  try {
    response = await fetchImplementation(PUSHOVER_MESSAGES_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(PUSHOVER_REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new PushoverDeliveryError(
      "The Pushover request could not be completed.",
      {
        code: "request_failed",
        retryable: true,
        cause: error,
      },
    );
  }

  let responseBody: unknown;

  try {
    responseBody = await response.json();
  } catch (error) {
    throw new PushoverDeliveryError(
      "Pushover returned an unreadable response.",
      {
        code: "invalid_response",
        retryable: response.status >= 500,
        cause: error,
      },
    );
  }

  if (!response.ok || !isRecord(responseBody) || responseBody.status !== 1) {
    throw new PushoverDeliveryError(getPushoverErrorMessage(responseBody), {
      code: "request_rejected",
      retryable: response.status === 429 || response.status >= 500,
    });
  }

  if (typeof responseBody.request !== "string" || !responseBody.request) {
    throw new PushoverDeliveryError(
      "Pushover did not return a request identifier.",
      {
        code: "invalid_response",
        retryable: true,
      },
    );
  }

  return { providerRequestId: responseBody.request };
}
