import type { OutletLocationRecord } from "./outletMdmTypes";

type LocationListResponse = {
  ok: boolean;
  data?: OutletLocationRecord[];
  error?: string;
};

type LocationUpsertResponse = {
  ok: boolean;
  data?: OutletLocationRecord;
  error?: string;
};

export async function fetchOutlets(
  tenantId: string
): Promise<OutletLocationRecord[]> {
  const res = await fetch("/api/mdm/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "location.list",
      tenant_id: tenantId,
    }),
  });

  const json = (await res.json()) as LocationListResponse;

  if (!res.ok || !json.ok) {
    throw new Error(json.error ?? "Failed to fetch outlets");
  }

  return json.data ?? [];
}

export async function upsertOutlet(
  payload: OutletLocationRecord
): Promise<OutletLocationRecord | null> {
  const res = await fetch("/api/scheduler/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "location.upsert",
      tenant_id: payload.tenant_id,
      payload,
    }),
  });

  const json = (await res.json()) as LocationUpsertResponse & {
    reason?: string;
  };

  if (!res.ok || !json.ok) {
    throw new Error(json.error ?? json.reason ?? "Failed to save outlet");
  }

  return json.data ?? null;
}