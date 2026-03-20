// src/app/api/claims/receipt/route.ts

export const runtime = "nodejs";

/**
 * CHANGELOG
 * ----------------------------------------------------------------------
 * 2026-03-19
 * - ✅ REFACTOR: remove direct DynamoDB read from Next app route
 * - ✅ REFACTOR: remove direct S3 signed URL generation from Next app route
 * - ✅ FIX: convert claims receipt route into gateway-first proxy
 * - ✅ KEEP: existing request contract GET /api/claims/receipt?id=...
 * - ✅ KEEP: existing behavior of redirecting browser to receipt preview URL
 * - ✅ ALIGN: use Claims gateway detail response as source of truth
 *   ({ ok, data: { claim, audit, receipt } })
 */

import { NextResponse } from "next/server";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function getGatewayApiBase(): string {
  const base =
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
    process.env.AX_CACHE_API_BASE ||
    "";

  return trimTrailingSlash(base);
}

function buildClaimDetailUrl(id: string): string {
  return `${getGatewayApiBase()}/claims/${encodeURIComponent(id)}`;
}

function extractReceiptPreviewUrl(payload: unknown): string {
  if (!isRecord(payload)) return "";

  const data = payload.data;
  if (!isRecord(data)) return "";

  const receipt = data.receipt;
  if (!isRecord(receipt)) return "";

  const previewUrl = receipt.previewUrl;
  return typeof previewUrl === "string" ? previewUrl.trim() : "";
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!isRecord(payload)) return fallback;

  const reason = payload.reason;
  if (typeof reason === "string" && reason.trim()) return reason;

  const message = payload.message;
  if (typeof message === "string" && message.trim()) return message;

  const error = payload.error;
  if (typeof error === "string" && error.trim()) return error;

  return fallback;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = (searchParams.get("id") || "").trim();

  if (!id) {
    return NextResponse.json(
      { ok: false, reason: "Missing claim id" },
      { status: 400 }
    );
  }

  const gatewayBase = getGatewayApiBase();

  if (!gatewayBase) {
    return NextResponse.json(
      { ok: false, reason: "Claims gateway base is not configured" },
      { status: 500 }
    );
  }

  const upstreamUrl = buildClaimDetailUrl(id);

  try {
    console.log("[claims/receipt proxy] upstreamUrl =", upstreamUrl);

    const upstream = await fetch(upstreamUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const payload = (await upstream.json().catch(() => null)) as unknown;

    if (!upstream.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: extractErrorMessage(payload, "Failed to load claim detail"),
        },
        { status: upstream.status }
      );
    }

    const previewUrl = extractReceiptPreviewUrl(payload);

    if (!previewUrl) {
      return NextResponse.json(
        { ok: false, reason: "Receipt preview URL not found" },
        { status: 404 }
      );
    }

    return NextResponse.redirect(previewUrl);
  } catch (error) {
    console.error("[claims/receipt proxy] error", error);

    return NextResponse.json(
      { ok: false, reason: "Internal server error" },
      { status: 500 }
    );
  }
}