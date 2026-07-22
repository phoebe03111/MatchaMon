import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import {
  persistCatalogCheckFailure,
  persistCatalogCheckSuccess,
} from "@/db/catalog-monitor";
import { dispatchPendingPushoverNotifications } from "@/db/notification-deliveries";
import { checkMarukyuKoyamaenCatalogWithBrowserless } from "@/lib/catalog/browserless-marukyu-koyamaen-catalog";
import {
  MarukyuKoyamaenCatalogError,
} from "@/lib/catalog/marukyu-koyamaen-catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  return match?.[1] ?? null;
}

function secretsMatch(candidate: string, expected: string) {
  const candidateBytes = Buffer.from(candidate);
  const expectedBytes = Buffer.from(expected);

  return (
    candidateBytes.length === expectedBytes.length &&
    timingSafeEqual(candidateBytes, expectedBytes)
  );
}

function jsonResponse(body: unknown, status: number, headers?: HeadersInit) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function persistenceErrorResponse() {
  return jsonResponse(
    {
      ok: false,
      error: {
        code: "persistence_failed",
        message: "The catalog result could not be saved.",
      },
    },
    500,
  );
}

function notificationErrorResponse(result: unknown) {
  return jsonResponse(
    {
      ok: false,
      result,
      error: {
        code: "notification_failed",
        message:
          "The catalog result was saved, but a restock notification could not be delivered.",
      },
    },
    502,
  );
}

async function saveCatalogFailure(error: unknown) {
  const isCatalogError = error instanceof MarukyuKoyamaenCatalogError;

  await persistCatalogCheckFailure({
    checkedAt: new Date(),
    errorCode: isCatalogError ? error.code : "internal_error",
    errorMessage: isCatalogError
      ? error.message
      : "The catalog check failed unexpectedly.",
  });
}

function catalogErrorResponse(error: unknown) {
  if (
    error instanceof MarukyuKoyamaenCatalogError &&
    error.code === "cloudflare_challenge"
  ) {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "source_blocked",
          message:
            "Marukyu Koyamaen blocked the request with a Cloudflare security challenge.",
        },
      },
      503,
    );
  }

  if (error instanceof MarukyuKoyamaenCatalogError) {
    if (error.code === "browser_service_unavailable") {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "browser_unavailable",
            message: "The remote browser service is unavailable.",
          },
        },
        502,
      );
    }

    return jsonResponse(
      {
        ok: false,
        error: {
          code: "source_unavailable",
          message: error.message,
        },
      },
      502,
    );
  }

  return jsonResponse(
    {
      ok: false,
      error: {
        code: "internal_error",
        message: "The monitor probe failed unexpectedly.",
      },
    },
    500,
  );
}

export async function POST(request: Request) {
  const monitorSecret = process.env.MONITOR_SECRET;
  const browserlessApiToken = process.env.BROWSERLESS_API_TOKEN?.trim();
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!monitorSecret || !browserlessApiToken || !databaseUrl) {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "monitor_not_configured",
          message: "The monitor probe is not configured.",
        },
      },
      503,
    );
  }

  const bearerToken = getBearerToken(request);

  if (!bearerToken || !secretsMatch(bearerToken, monitorSecret)) {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "unauthorized",
          message: "A valid monitor secret is required.",
        },
      },
      401,
      { "WWW-Authenticate": "Bearer" },
    );
  }

  let result;

  try {
    result = await checkMarukyuKoyamaenCatalogWithBrowserless({
      apiToken: browserlessApiToken,
    });
  } catch (error) {
    try {
      await saveCatalogFailure(error);
    } catch (persistenceError) {
      console.error(
        "Failed to persist a catalog monitoring failure.",
        persistenceError,
      );
      return persistenceErrorResponse();
    }

    return catalogErrorResponse(error);
  }

  let persistedCheck;

  try {
    persistedCheck = await persistCatalogCheckSuccess(result);
  } catch (error) {
    console.error("Failed to persist a successful catalog check.", error);
    return persistenceErrorResponse();
  }

  let notification;

  try {
    notification = await dispatchPendingPushoverNotifications();
  } catch (error) {
    console.error("Failed to process Pushover notification deliveries.", error);
    return notificationErrorResponse(result);
  }

  if (notification.status === "failed") {
    return notificationErrorResponse(result);
  }

  return jsonResponse(
    {
      ok: true,
      result,
      notification: {
        queued: persistedCheck.notificationDelivery?.status ?? null,
        ...notification,
      },
    },
    200,
  );
}
