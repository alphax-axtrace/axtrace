/* ======================================================================
   src/lib/mdm/getLocationList.ts
   ====================================================================== */

import type {
  CountryCode,
  LocationRecordStatus,
  OutletLocationRecord,
  TimeZoneCode,
} from "@/components/mdm/outlets/outletMdmTypes";

type GatewayLocation = {
  pk?: string;
  sk?: string;
  tenant_id?: string;
  entity_type?: string;

  location_id?: string;
  locationId?: string;

  location_label?: string;
  locationLabel?: string;

  location_name_raw?: string;

  country_code?: string;
  time_zone?: string;
  record_status?: string;

  postal_district_code?: string;
  postal_district_label?: string;
  postal_district_confidence?: string;
  postal_district_source?: string;

  search_aliases?: string[];

  loaded_at?: string;
  updated_at?: string;
};

type GatewayLocationListResponse = {
  ok?: boolean;
  tenant_id?: string;
  count?: number;
  items?: GatewayLocation[];
  data?: GatewayLocation[] | { items?: GatewayLocation[] };
  payload?: { items?: GatewayLocation[] };
  reason?: string;
  message?: string;
  error?: string;
};

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function resolveGatewayBase(): string {
  return trimTrailingSlash(
    asString(
      process.env.AXTRACE_API_BASE ||
        process.env.AUTH_GATEWAY_BASE_URL ||
        process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
        process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL
    )
  );
}

function isCountryCode(value: string): value is CountryCode {
  return value === "SG" || value === "MY" || value === "CN";
}

function isTimeZoneCode(value: string): value is TimeZoneCode {
  return (
    value === "Asia/Singapore" ||
    value === "Asia/Kuala_Lumpur" ||
    value === "Asia/Shanghai"
  );
}

function isRecordStatus(value: string): value is LocationRecordStatus {
  return value === "ACTIVE" || value === "INACTIVE";
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function extractItems(payload: GatewayLocationListResponse): GatewayLocation[] {
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.payload?.items)) return payload.payload.items;

  if (Array.isArray(payload.data)) return payload.data;
  if (
    payload.data &&
    typeof payload.data === "object" &&
    !Array.isArray(payload.data) &&
    Array.isArray(payload.data.items)
  ) {
    return payload.data.items;
  }

  return [];
}

function normalizeLocation(
  item: GatewayLocation,
  tenantId: string
): OutletLocationRecord | null {
  const locationId = asString(item.location_id) || asString(item.locationId);

  if (!locationId) return null;

  const locationLabel =
    asString(item.location_label) ||
    asString(item.locationLabel) ||
    locationId;

  const countryCodeRaw = asString(item.country_code) || "SG";
  const timeZoneRaw = asString(item.time_zone) || "Asia/Singapore";
  const recordStatusRaw = asString(item.record_status) || "ACTIVE";

  return {
    pk: asString(item.pk) || `TENANT#${tenantId.toUpperCase()}`,
    sk: asString(item.sk) || `LOCATION#${locationId}`,

    tenant_id: asString(item.tenant_id) || tenantId,
    entity_type: "LOCATION",

    location_id: locationId,
    location_label: locationLabel,
    location_name_raw: asString(item.location_name_raw) || locationLabel,

    record_status: isRecordStatus(recordStatusRaw)
      ? recordStatusRaw
      : "ACTIVE",

    country_code: isCountryCode(countryCodeRaw) ? countryCodeRaw : "SG",

    time_zone: isTimeZoneCode(timeZoneRaw)
      ? timeZoneRaw
      : "Asia/Singapore",

    postal_district_code: asString(item.postal_district_code),
    postal_district_label: asString(item.postal_district_label),
    postal_district_confidence: asString(item.postal_district_confidence),
    postal_district_source: asString(item.postal_district_source),

    search_aliases: toStringArray(item.search_aliases),

    loaded_at: asString(item.loaded_at),
    updated_at: asString(item.updated_at),
  };
}

async function fetchLocationList(
  gatewayBase: string,
  tenantId: string
): Promise<GatewayLocationListResponse> {
  const attempts = [
    `/mdm/locations?tenant_id=${encodeURIComponent(tenantId)}`,
    `/locations?tenant_id=${encodeURIComponent(tenantId)}`,
    `/scheduler/locations?tenant_id=${encodeURIComponent(tenantId)}`,
  ];

  let lastError = "Failed to load locations.";

  for (const path of attempts) {
    const res = await fetch(`${gatewayBase}${path}`, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const json = (await res.json().catch(() => null)) as
      | GatewayLocationListResponse
      | null;

    if (res.ok && json) {
      return json;
    }

    lastError =
      json?.reason || json?.message || json?.error || `HTTP ${res.status}`;

    if (res.status !== 404 && res.status !== 403) {
      break;
    }
  }

  return {
    ok: false,
    error: lastError,
    items: [],
  };
}

export async function getLocationList(
  tenantId: string
): Promise<OutletLocationRecord[]> {
  const normalizedTenantId = tenantId.trim().toLowerCase();
  const gatewayBase = resolveGatewayBase();

  if (!gatewayBase) {
    console.error("[MDM] Missing API gateway base env.");
    return [];
  }

  const payload = await fetchLocationList(gatewayBase, normalizedTenantId);
  const items = extractItems(payload);

  return items
    .map((item) => normalizeLocation(item, normalizedTenantId))
    .filter((item): item is OutletLocationRecord => item !== null)
    .sort((a, b) => a.location_label.localeCompare(b.location_label));
}