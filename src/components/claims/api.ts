// src/components/claims/api.ts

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

async function parseJsonSafe(res: Response): Promise<any> {
  const text = await res.text();

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function extractErrorMessage(
  payload: any,
  fallback: string
): string {
  if (!payload || typeof payload !== "object") return fallback;

  return (
    (typeof payload.reason === "string" && payload.reason.trim()) ||
    (typeof payload.message === "string" && payload.message.trim()) ||
    (typeof payload.error === "string" && payload.error.trim()) ||
    fallback
  );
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

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, "Failed to list claims"));
  }

  return {
    ok: Boolean(data?.ok),
    items: Array.isArray(data?.items) ? data.items : [],
    nextToken: typeof data?.nextToken === "string" ? data.nextToken : "",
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

  if (!res.ok) {
    throw new Error(
      extractErrorMessage(data, "Failed to list employee directory")
    );
  }

  return Array.isArray(data?.items) ? data.items : [];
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

  if (!res.ok) {
    throw new Error(
      extractErrorMessage(data, "Failed to upsert employee directory")
    );
  }

  if (!data?.item) {
    throw new Error("Employee directory response is empty");
  }

  return data.item as EmployeeDirectoryItem;
}