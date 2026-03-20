// src/components/claims/api.ts

/**
 * CHANGELOG
 * ----------------------------------------------------------------------
 * 2026-03-14
 * - Removed all explicit `any` usage to satisfy
 *   @typescript-eslint/no-explicit-any
 * - Changed parseJsonSafe() to return `unknown`
 * - Added safe object guard for error extraction
 * - Preserved existing API behavior and response shaping
 * - Kept return contracts unchanged to avoid frontend breakage
 *
 * 2026-03-16
 * - Added feature-flagged API routing for Claims Gateway migration
 * - Preserved legacy local direct route as fallback
 * - Added backward-compatible URL builder so existing callers do not change
 * - Reused shared AxTrace staging API base when gateway flag is enabled
 * - Kept all exported function names and return contracts unchanged
 * - Mapped legacy UpdateClaimStatusInput.action values
 *   (APPROVE / REJECT / PAID) to gateway status payload
 *   (APPROVED / REJECTED / PAID)
 *
 * 2026-03-16
 * - Added automatic API Gateway Lambda response body unwrap
 * - Added gateway support for claim detail route
 *
 * 2026-03-18
 * - ✅ FIX: route gateway employee directory calls to /claims/employees
 *   instead of /employees so they work behind custom domain API mapping
 * - ✅ FIX: centralised gateway claims base as {AXTRACE_API_BASE}/claims
 * - ✅ FIX: trim trailing slash from shared API base to avoid //claims URLs
 * - ✅ FIX: preserve legacy local /api/claims fallback when gateway flag is off
 * - ✅ FIX: keep claim detail + status update on /claims namespace
 * - ✅ KEEP: existing export names and return contracts unchanged
 *
 * 2026-03-18
 * - ✅ FIX: route gateway claims listing to /claims/list instead of /claims
 *   to avoid custom-domain root-path ambiguity causing 404/CORS symptoms
 * - ✅ KEEP: legacy mode still uses /api/claims/list
 * - ✅ KEEP: employee directory gateway routes unchanged at /claims/employees
 *
 * 2026-03-19
 * - ✅ FIX: normalize claim detail response for both wrapped gateway shape
 *   ({ ok, data: { claim, audit, receipt } }) and legacy flat shape
 *   ({ claim, audit, receipt })
 * - ✅ FIX: prevent empty audit panel when frontend calls staging gateway
 *   directly and receives wrapped detail payload
 * - ✅ KEEP: getClaimDetail() return contract unchanged for UI consumers
 * - ✅ ADD: safe normalization helpers for claim detail payload parsing
 */

import type {
  ClaimDetail,
  ListClaimsInput,
  ListClaimsResult,
  UpdateClaimStatusInput,
  UpdateClaimStatusResult,
  UpdateClaimInfoInput,
  UpdateClaimInfoResult,
} from "./types";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

/**
 * Handles BOTH
 * 1. normal JSON
 * 2. API Gateway Lambda proxy { statusCode, headers, body }
 */
async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();

  if (!text) return null;

  try {
    const parsed = JSON.parse(text);

    if (
      parsed &&
      typeof parsed === "object" &&
      "body" in parsed &&
      typeof parsed.body === "string"
    ) {
      try {
        return JSON.parse(parsed.body);
      } catch {
        return parsed.body;
      }
    }

    return parsed;
  } catch {
    return null;
  }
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

export type EmployeeDirectoryItem = {
  phone: string;
  employeeId?: string | null;
  employeeName?: string | null;
  active?: boolean | null;
  updatedAt?: number | null;
};

const LEGACY_BASE = "/api/claims";

const USE_CLAIMS_GATEWAY =
  process.env.NEXT_PUBLIC_USE_CLAIMS_GATEWAY === "true";

const SHARED_API_BASE =
  process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
  process.env.AX_CACHE_API_BASE ||
  "";

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function getGatewayApiBase(): string {
  return trimTrailingSlash(SHARED_API_BASE);
}

function getGatewayClaimsBase(): string {
  return `${getGatewayApiBase()}/claims`;
}

function buildUrl(mode: "legacy" | "gateway", path: string): string {
  if (mode === "gateway") {
    return `${getGatewayClaimsBase()}${path}`;
  }

  return `${LEGACY_BASE}${path}`;
}

function getMode(): "legacy" | "gateway" {
  if (USE_CLAIMS_GATEWAY && getGatewayApiBase().trim()) {
    return "gateway";
  }

  return "legacy";
}

function isClaimDetail(value: unknown): value is ClaimDetail {
  if (!isRecord(value)) return false;

  const claim = value.claim;
  const audit = value.audit;
  const receipt = value.receipt;

  const hasClaim = claim === null || claim === undefined || isRecord(claim);
  const hasAudit = audit === null || audit === undefined || Array.isArray(audit);
  const hasReceipt =
    receipt === null || receipt === undefined || isRecord(receipt);

  return hasClaim && hasAudit && hasReceipt;
}

function normalizeClaimDetailPayload(payload: unknown): ClaimDetail | null {
  if (!isRecord(payload)) return null;

  const wrappedData = payload.data;
  if (isClaimDetail(wrappedData)) {
    return wrappedData;
  }

  if (isClaimDetail(payload)) {
    return payload;
  }

  return null;
}

export async function listClaims(
  input: ListClaimsInput = {}
): Promise<ListClaimsResult> {
  const mode = getMode();

  const params = new URLSearchParams();

  if (input.workspace) params.set("workspace", input.workspace);
  if (input.limit != null) params.set("limit", String(input.limit));
  if (input.nextToken) params.set("nextToken", input.nextToken);

  const qs = params.toString();

  const url =
    mode === "gateway"
      ? qs
        ? buildUrl("gateway", `/list?${qs}`)
        : buildUrl("gateway", "/list")
      : qs
        ? buildUrl("legacy", `/list?${qs}`)
        : buildUrl("legacy", "/list");

  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseJsonSafe(res);
  const obj = isRecord(data) ? data : null;

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, "Failed to list claims"));
  }

  return {
    ok: Boolean(obj?.ok),
    items: Array.isArray(obj?.items)
      ? (obj.items as ListClaimsResult["items"])
      : [],
    nextToken: typeof obj?.nextToken === "string" ? obj.nextToken : "",
  };
}

export async function getClaimDetail(id: string): Promise<ClaimDetail> {
  const cleanId = String(id ?? "").trim();

  if (!cleanId) {
    throw new Error("Claim id is required");
  }

  const mode = getMode();

  const url =
    mode === "gateway"
      ? buildUrl("gateway", `/${encodeURIComponent(cleanId)}`)
      : buildUrl("legacy", `/detail?id=${encodeURIComponent(cleanId)}`);

  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  const payload = await parseJsonSafe(res);

  if (!res.ok) {
    throw new Error(extractErrorMessage(payload, "Failed to get claim detail"));
  }

  const normalized = normalizeClaimDetailPayload(payload);

  if (!normalized) {
    throw new Error("Claim detail response is empty");
  }

  return normalized;
}

export async function updateClaimStatus(
  input: UpdateClaimStatusInput
): Promise<UpdateClaimStatusResult> {
  const mode = getMode();

  let res: Response;

  if (mode === "gateway") {
    const cleanId = String(input.id ?? "").trim();

    if (!cleanId) {
      throw new Error("Claim id is required");
    }

    const nextStatus =
      input.action === "APPROVE"
        ? "APPROVED"
        : input.action === "REJECT"
          ? "REJECTED"
          : "PAID";

    res = await fetch(
      buildUrl("gateway", `/${encodeURIComponent(cleanId)}/status`),
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: nextStatus,
          reason: input.reason ?? undefined,
        }),
      }
    );
  } else {
    res = await fetch(buildUrl("legacy", "/update-status"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });
  }

  const data = (await parseJsonSafe(res)) as UpdateClaimStatusResult | null;

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, "Failed to update claim status"));
  }

  return {
    ok: Boolean(data?.ok),
    id: typeof data?.id === "string" ? data.id : input.id,
    status: data?.status,
    reason: typeof data?.reason === "string" ? data.reason : undefined,
  };
}

export async function updateClaimInfo(
  input: UpdateClaimInfoInput
): Promise<UpdateClaimInfoResult> {
  const mode = getMode();

  if (mode === "gateway") {
    throw new Error(
      "Claim info update is not yet supported on the Claims Gateway route"
    );
  }

  const res = await fetch(buildUrl("legacy", "/update-info"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = (await parseJsonSafe(res)) as UpdateClaimInfoResult | null;

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, "Failed to update claim info"));
  }

  return {
    ok: Boolean(data?.ok),
    id: typeof data?.id === "string" ? data.id : input.id,
  };
}

export async function listEmployeeDirectory(): Promise<EmployeeDirectoryItem[]> {
  const mode = getMode();

  const res = await fetch(
    mode === "gateway"
      ? buildUrl("gateway", "/employees")
      : buildUrl("legacy", "/employee-directory"),
    {
      method: "GET",
      cache: "no-store",
    }
  );

  const data = await parseJsonSafe(res);
  const obj = isRecord(data) ? data : null;

  if (!res.ok) {
    throw new Error(
      extractErrorMessage(data, "Failed to list employee directory")
    );
  }

  return Array.isArray(obj?.items)
    ? (obj.items as EmployeeDirectoryItem[])
    : [];
}

export async function upsertEmployeeDirectory(input: {
  phone: string;
  employeeId?: string | null;
  employeeName?: string | null;
  active?: boolean | null;
}): Promise<EmployeeDirectoryItem> {
  const mode = getMode();

  const res = await fetch(
    mode === "gateway"
      ? buildUrl("gateway", "/employees")
      : buildUrl("legacy", "/employee-directory"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    }
  );

  const data = await parseJsonSafe(res);
  const obj = isRecord(data) ? data : null;

  if (!res.ok) {
    throw new Error(
      extractErrorMessage(data, "Failed to upsert employee directory")
    );
  }

  if (!obj?.item) {
    throw new Error("Employee directory response is empty");
  }

  return obj.item as EmployeeDirectoryItem;
}