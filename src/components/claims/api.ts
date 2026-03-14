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
 */

import type {
  ClaimDetail,
  ListClaimsInput,
  ListClaimsResult,
  GetClaimDetailResult,
  UpdateClaimStatusInput,
  UpdateClaimStatusResult,
  UpdateClaimInfoInput,
  UpdateClaimInfoResult,
} from "./types";

const BASE = "/api/claims";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();

  if (!text) return null;

  try {
    return JSON.parse(text) as unknown;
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

export async function listClaims(
  input: ListClaimsInput = {}
): Promise<ListClaimsResult> {
  const params = new URLSearchParams();

  if (input.workspace) params.set("workspace", input.workspace);
  if (input.limit != null) params.set("limit", String(input.limit));
  if (input.nextToken) params.set("nextToken", input.nextToken);

  const qs = params.toString();
  const url = qs ? `${BASE}/list?${qs}` : `${BASE}/list`;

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
    items: Array.isArray(obj?.items) ? (obj.items as ListClaimsResult["items"]) : [],
    nextToken: typeof obj?.nextToken === "string" ? obj.nextToken : "",
  };
}

export async function getClaimDetail(id: string): Promise<ClaimDetail> {
  const cleanId = String(id ?? "").trim();
  if (!cleanId) {
    throw new Error("Claim id is required");
  }

  const res = await fetch(`${BASE}/detail?id=${encodeURIComponent(cleanId)}`, {
    method: "GET",
    cache: "no-store",
  });

  const data = (await parseJsonSafe(res)) as GetClaimDetailResult | null;

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, "Failed to get claim detail"));
  }

  if (!data?.data) {
    throw new Error("Claim detail response is empty");
  }

  return data.data;
}

export async function updateClaimStatus(
  input: UpdateClaimStatusInput
): Promise<UpdateClaimStatusResult> {
  const res = await fetch(`${BASE}/update-status`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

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
  const res = await fetch(`${BASE}/update-info`, {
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
  const res = await fetch(`${BASE}/employee-directory`, {
    method: "GET",
    cache: "no-store",
  });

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
  const res = await fetch(`${BASE}/employee-directory`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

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