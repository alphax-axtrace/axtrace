import type {
  CountryCode,
  LocationRecordStatus,
  OutletLocationRecord,
  TimeZoneCode,
} from "./outletMdmTypes";

function isLocationRecordStatus(value: string): value is LocationRecordStatus {
  return value === "ACTIVE" || value === "INACTIVE";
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

function normalizeNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string") {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

export function normalizeOutletRecord(
  outlet: Partial<OutletLocationRecord> | null | undefined
): OutletLocationRecord {
  const recordStatus = outlet?.record_status ?? "ACTIVE";
  const countryCode = outlet?.country_code ?? "SG";
  const timeZone = outlet?.time_zone ?? "Asia/Singapore";

  const requiredSkills = normalizeStringArray(outlet?.required_skills);
  const legacyRequiredSkill = outlet?.required_skill ?? requiredSkills[0] ?? "";

  return {
    pk: outlet?.pk,
    sk: outlet?.sk,

    tenant_id: outlet?.tenant_id ?? "INFINIX",
    entity_type: "LOCATION",

    location_id: outlet?.location_id ?? "",
    location_label: outlet?.location_label ?? "",
    location_name_raw: outlet?.location_name_raw ?? outlet?.location_label ?? "",

    record_status: isLocationRecordStatus(recordStatus)
      ? recordStatus
      : "ACTIVE",

    country_code: isCountryCode(countryCode) ? countryCode : "SG",

    time_zone: isTimeZoneCode(timeZone) ? timeZone : "Asia/Singapore",

    address: outlet?.address ?? "",
    operating_days: normalizeStringArray(outlet?.operating_days),
    operating_start_time: outlet?.operating_start_time ?? "",
    operating_end_time: outlet?.operating_end_time ?? "",
    required_workers: normalizeNumber(outlet?.required_workers),
    required_skills: requiredSkills,
    required_skill: legacyRequiredSkill,
    gender_requirement: outlet?.gender_requirement ?? "",

    postal_district_code: outlet?.postal_district_code ?? "",
    postal_district_label: outlet?.postal_district_label ?? "",
    postal_district_confidence: outlet?.postal_district_confidence ?? "",
    postal_district_source: outlet?.postal_district_source ?? "",

    search_aliases: normalizeStringArray(outlet?.search_aliases),

    loaded_at: outlet?.loaded_at,
    updated_at: outlet?.updated_at,
  };
}