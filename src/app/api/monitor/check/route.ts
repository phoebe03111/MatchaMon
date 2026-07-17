import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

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

export async function POST(request: Request) {
  const monitorSecret = process.env.MONITOR_SECRET;
  const browserlessApiToken = process.env.BROWSERLESS_API_TOKEN?.trim();

  if (!monitorSecret || !browserlessApiToken) {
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

  try {
    const result = await checkMarukyuKoyamaenCatalogWithBrowserless({
      apiToken: browserlessApiToken,
    });

    return jsonResponse({ ok: true, result }, 200);
  } catch (error) {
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
}
