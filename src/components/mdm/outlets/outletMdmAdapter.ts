import type {
  CountryCode,
  LocationRecordStatus,
  OperatingDayCode,
  OutletCoverageRequirement,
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

function isOperatingDayCode(value: string): value is OperatingDayCode {
  return (
    value === "MON" ||
    value === "TUE" ||
    value === "WED" ||
    value === "THU" ||
    value === "FRI" ||
    value === "SAT" ||
    value === "SUN"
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

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeLocationId(value: unknown): string {
  return normalizeString(value).toUpperCase();
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function normalizeOperatingDays(value: unknown): OperatingDayCode[] {
  return normalizeStringArray(value)
    .map((day) => day.toUpperCase())
    .filter(isOperatingDayCode);
}

function normalizeCoverageRequirement(
  value: unknown,
): OutletCoverageRequirement | null {
  if (!value || typeof value !== "object") return null;

  const candidate = value as Partial<OutletCoverageRequirement>;

  const operatingStartTime = normalizeString(candidate.operating_start_time);
  const operatingEndTime = normalizeString(candidate.operating_end_time);
  const operatingDays = normalizeOperatingDays(candidate.operating_days);

  if (!operatingStartTime || !operatingEndTime || operatingDays.length === 0) {
    return null;
  }

  const requiredSkill = normalizeString(candidate.required_skill);
  const coverageId =
    normalizeString(candidate.coverage_id) ||
    [
      requiredSkill || "GEN",
      operatingDays.join("_"),
      operatingStartTime.replace(":", ""),
      operatingEndTime.replace(":", ""),
    ].join("_");

  const recordStatus = normalizeString(candidate.record_status);

  return {
    coverage_id: coverageId,
    operating_start_time: operatingStartTime,
    operating_end_time: operatingEndTime,
    operating_days: operatingDays,
    required_skill: requiredSkill,
    required_workers: normalizeString(candidate.required_workers),
    gender_requirement: normalizeString(candidate.gender_requirement),
    record_status: isLocationRecordStatus(recordStatus)
      ? recordStatus
      : "ACTIVE",
  };
}

function normalizeCoverageRequirements(
  value: unknown,
): OutletCoverageRequirement[] {
  if (!Array.isArray(value)) return [];

  return value
    .map(normalizeCoverageRequirement)
    .filter((item): item is OutletCoverageRequirement => item !== null);
}

export function normalizeOutletRecord(
  outlet: Partial<OutletLocationRecord> | null | undefined,
): OutletLocationRecord {
  const recordStatus = outlet?.record_status ?? "ACTIVE";
  const countryCode = outlet?.country_code ?? "SG";
  const timeZone = outlet?.time_zone ?? "Asia/Singapore";

  const requiredSkills = normalizeStringArray(outlet?.required_skills);
  const legacyRequiredSkill = outlet?.required_skill ?? requiredSkills[0] ?? "";

  return {
    pk: outlet?.pk,
    sk: outlet?.sk,

    tenant_id: outlet?.tenant_id ?? "",
    entity_type: "LOCATION",

    location_id: normalizeLocationId(outlet?.location_id),
    location_label: outlet?.location_label ?? "",
    location_name_raw:
      outlet?.location_name_raw ?? outlet?.location_label ?? "",

    record_status: isLocationRecordStatus(recordStatus)
      ? recordStatus
      : "ACTIVE",

    country_code: isCountryCode(countryCode) ? countryCode : "SG",

    time_zone: isTimeZoneCode(timeZone) ? timeZone : "Asia/Singapore",

    service_start_date: outlet?.service_start_date ?? "",
    service_end_date: outlet?.service_end_date ?? "",

    address: outlet?.address ?? "",

    operating_days: normalizeStringArray(outlet?.operating_days),
    operating_start_time: outlet?.operating_start_time ?? "",
    operating_end_time: outlet?.operating_end_time ?? "",

    required_workers:
      typeof outlet?.required_workers === "string"
        ? outlet.required_workers
        : normalizeNumber(outlet?.required_workers),

    required_skills: requiredSkills,
    required_skill: legacyRequiredSkill,
    gender_requirement: outlet?.gender_requirement ?? "",

    operating_slots: normalizeStringArray(outlet?.operating_slots),
    raw_requirement_notes: normalizeStringArray(outlet?.raw_requirement_notes),
    source_notes: outlet?.source_notes ?? "",

    coverage_requirements: normalizeCoverageRequirements(
      outlet?.coverage_requirements,
    ),
    coverage_notes: outlet?.coverage_notes ?? "",
    coverage_updated_at: outlet?.coverage_updated_at,
    coverage_updated_by: outlet?.coverage_updated_by,

    postal_district_code: outlet?.postal_district_code ?? "",
    postal_district_label: outlet?.postal_district_label ?? "",
    postal_district_confidence: outlet?.postal_district_confidence ?? "",
    postal_district_source: outlet?.postal_district_source ?? "",

    search_aliases: normalizeStringArray(outlet?.search_aliases),

    loaded_at: outlet?.loaded_at,
    updated_at: outlet?.updated_at,
  };
}
