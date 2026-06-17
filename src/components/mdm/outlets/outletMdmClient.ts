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
  reason?: string;
};

function normalizeLocationId(value: string): string {
  return value.trim().toUpperCase();
}

export async function fetchOutlets(
  tenantId: string,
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
  tenantId: string,
  payload: OutletLocationRecord,
): Promise<OutletLocationRecord | null> {
  const normalizedLocationId = normalizeLocationId(payload.location_id);

  const res = await fetch("/api/scheduler/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "location.upsert",
      tenant_id: tenantId,
      payload: {
        ...payload,
        tenant_id: tenantId,
        location_id: normalizedLocationId,
      },
    }),
  });

  const json = (await res.json()) as LocationUpsertResponse;

  if (!res.ok || !json.ok) {
    throw new Error(json.error ?? json.reason ?? "Failed to save outlet");
  }

  return json.data ?? null;
}
