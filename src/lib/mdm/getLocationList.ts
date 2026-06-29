/* ======================================================================
   src/lib/mdm/getLocationList.ts
   ====================================================================== */

import type {
  CountryCode,
  LocationRecordStatus,
  OutletLocationRecord,
  TimeZoneCode,
} from "@/components/mdm/outlets/outletMdmTypes";

type GatewayLocation = Partial<OutletLocationRecord> & {
  locationId?: string;
  locationName?: string;
  locationLabel?: string;
  locationNameRaw?: string;

  countryCode?: string;
  timeZone?: string;
  status?: string;

  serviceStartDate?: string;
  serviceEndDate?: string;

  operatingDays?: string | string[];
  operatingStartTime?: string;
  operatingEndTime?: string;
  operatingSlots?: string[];

  requiredSkill?: string;
  requiredSkills?: string[];

  genderRequirement?: string;
  rawRequirementNotes?: string[];

  coverageRequirements?: OutletLocationRecord["coverage_requirements"];
  coverageNotes?: string;
  coverageUpdatedAt?: string;
  coverageUpdatedBy?: string;

  aliases?: string[];
  postalDistrictCode?: string;
  postalDistrictLabel?: string;
  postalDistrictConfidence?: string;
  postalDistrictSource?: string;
};

type GatewayLocationListResponse = {
  ok?: boolean;
  tenant_id?: string;
  tenant?: string;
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
      process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL,
    ),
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
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") return item.trim();

        if (typeof item === "object" && item !== null) {
          const record = item as Record<string, unknown>;

          return [
            asString(record.day),
            record.start_time && record.end_time
              ? `${asString(record.start_time)}-${asString(record.end_time)}`
              : "",
            asString(record.label),
          ]
            .filter(Boolean)
            .join(" ");
        }

        return "";
      })
      .filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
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
  tenantId: string,
): OutletLocationRecord | null {
  const locationId = asString(item.location_id) || asString(item.locationId);

  if (!locationId) return null;

  const locationLabel =
    asString(item.location_label) ||
    asString(item.locationLabel) ||
    asString(item.locationName) ||
    asString(item.location_name_raw) ||
    asString(item.locationNameRaw) ||
    locationId;

  const locationNameRaw =
    asString(item.location_name_raw) ||
    asString(item.locationNameRaw) ||
    locationLabel ||
    locationId;

  const countryCodeRaw =
    asString(item.country_code) || asString(item.countryCode) || "SG";

  const timeZoneRaw =
    asString(item.time_zone) || asString(item.timeZone) || "Asia/Singapore";

  const recordStatusRaw =
    asString(item.record_status) || asString(item.status) || "ACTIVE";

  const requiredSkills =
    toStringArray(item.required_skills).length > 0
      ? toStringArray(item.required_skills)
      : toStringArray(item.requiredSkills).length > 0
        ? toStringArray(item.requiredSkills)
        : asString(item.required_skill) || asString(item.requiredSkill)
          ? [asString(item.required_skill) || asString(item.requiredSkill)]
          : [];

  return {
    pk: asString(item.pk),
    sk: asString(item.sk),

    tenant_id: tenantId,
    entity_type: "LOCATION",

    location_id: locationId,
    location_label: locationLabel,
    location_name_raw: locationNameRaw,

    address: asString(item.address),

    record_status: isRecordStatus(recordStatusRaw) ? recordStatusRaw : "ACTIVE",
    country_code: isCountryCode(countryCodeRaw) ? countryCodeRaw : "SG",
    time_zone: isTimeZoneCode(timeZoneRaw) ? timeZoneRaw : "Asia/Singapore",

    service_start_date:
      asString(item.service_start_date) || asString(item.serviceStartDate),

    service_end_date:
      asString(item.service_end_date) || asString(item.serviceEndDate),

    postal_district_code:
      asString(item.postal_district_code) || asString(item.postalDistrictCode),

    postal_district_label:
      asString(item.postal_district_label) ||
      asString(item.postalDistrictLabel),

    postal_district_confidence:
      asString(item.postal_district_confidence) ||
      asString(item.postalDistrictConfidence),

    postal_district_source:
      asString(item.postal_district_source) ||
      asString(item.postalDistrictSource),

    operating_days:
      toStringArray(item.operating_days).length > 0
        ? toStringArray(item.operating_days)
        : toStringArray(item.operatingDays),

    operating_start_time:
      asString(item.operating_start_time) || asString(item.operatingStartTime),

    operating_end_time:
      asString(item.operating_end_time) || asString(item.operatingEndTime),

    operating_slots:
      toStringArray(item.operating_slots).length > 0
        ? toStringArray(item.operating_slots)
        : toStringArray(item.operatingSlots),

    required_skill:
      asString(item.required_skill) || asString(item.requiredSkill),
    required_skills: requiredSkills,

    gender_requirement:
      asString(item.gender_requirement) || asString(item.genderRequirement),

    raw_requirement_notes:
      toStringArray(item.raw_requirement_notes).length > 0
        ? toStringArray(item.raw_requirement_notes)
        : toStringArray(item.rawRequirementNotes),

    coverage_requirements: Array.isArray(item.coverage_requirements)
      ? item.coverage_requirements
      : Array.isArray(item.coverageRequirements)
        ? item.coverageRequirements
        : [],

    coverage_notes: asString(item.coverage_notes),

    coverage_updated_at: asString(item.coverage_updated_at),

    coverage_updated_by: asString(item.coverage_updated_by),

    search_aliases:
      toStringArray(item.search_aliases).length > 0
        ? toStringArray(item.search_aliases)
        : toStringArray(item.aliases),

    loaded_at: asString(item.loaded_at),
    updated_at: asString(item.updated_at),
  };
}

async function fetchLocationList(
  gatewayBase: string,
  tenantId: string,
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

    const json = (await res
      .json()
      .catch(() => null)) as GatewayLocationListResponse | null;

    if (res.ok && json) return json;

    lastError =
      json?.reason || json?.message || json?.error || `HTTP ${res.status}`;

    if (res.status !== 404 && res.status !== 403) break;
  }

  return {
    ok: false,
    error: lastError,
    items: [],
  };
}

export async function getLocationList(
  tenantId: string,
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
