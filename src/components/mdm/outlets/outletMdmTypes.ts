/* ======================================================================
   src/components/mdm/outlets/outletMdmTypes.ts
   ====================================================================== */

/* =========================
   ENUM TYPES
   ========================= */

export type LocationRecordStatus = "ACTIVE" | "INACTIVE";

export type CountryCode = "SG" | "MY" | "CN";

export type TimeZoneCode =
  | "Asia/Singapore"
  | "Asia/Kuala_Lumpur"
  | "Asia/Shanghai";

/* =========================
   GENERIC OPTION TYPE
   ========================= */

export type CodeLabelOption<TCode extends string = string> = {
  code: TCode;
  label: string;
};

/* =========================
   SUPPORTING TYPES
   ========================= */

export type OperatingDayCode =
  | "MON"
  | "TUE"
  | "WED"
  | "THU"
  | "FRI"
  | "SAT"
  | "SUN"
  | "PH"
  | "EPH";

export type GenderRequirementCode =
  | "ANY"
  | "MALE"
  | "FEMALE"
  | "male & female"
  | string;

export type OutletSkillCode =
  | "DW"
  | "GW"
  | "KH"
  | "CC"
  | string;

export type OutletCoverageRequirement = {
  coverage_id: string;
  operating_start_time: string;
  operating_end_time: string;
  operating_days: OperatingDayCode[];
  required_skill: OutletSkillCode;
  required_workers: string;
  gender_requirement: GenderRequirementCode;
  record_status: LocationRecordStatus;
};

/* =========================
   MAIN LOCATION RECORD
   ========================= */

export type OutletLocationRecord = {
  pk?: string;
  sk?: string;

  tenant_id: string;
  entity_type: "LOCATION";

  location_id: string;
  location_label: string;
  location_name_raw?: string;

  record_status: LocationRecordStatus;
  country_code: CountryCode;
  time_zone: TimeZoneCode;
  
  service_start_date?: string;
  service_end_date?: string;

  /* =========================================================
     EXISTING MVP FIELDS - KEEP FOR BACKWARD COMPATIBILITY
     ========================================================= */

  address?: string;

  operating_days?: string[];

  operating_start_time?: string;
  operating_end_time?: string;

  required_workers?: number | string;

  required_skills?: string[];
  required_skill?: string;

  gender_requirement?: GenderRequirementCode | string;

  raw_requirement_notes?: string[];

  /**
   * MVP: free-text operating slots.
   * Keep as string[] because existing OutletFormModal may use splitTextInput().
   */
  operating_slots?: string[];

  source_notes?: string;

  /* =========================================================
     NEW ADDITIVE COVERAGE MODEL
     One location can have many coverage requirements.
     Do not remove old flat fields yet.
     ========================================================= */

  coverage_requirements?: OutletCoverageRequirement[];

  coverage_notes?: string;
  coverage_updated_at?: string;
  coverage_updated_by?: string;

  /* =========================================================
     GEO / SEARCH
     ========================================================= */

  postal_district_code?: string;
  postal_district_label?: string;
  postal_district_confidence?: string;
  postal_district_source?: string;

  search_aliases: string[];

  /* =========================================================
     SYSTEM
     ========================================================= */

  loaded_at?: string;
  updated_at?: string;
};

/* =========================
   MODAL PROPS
   ========================= */

export type OutletFormModalProps = {
  open: boolean;
  mode: "create" | "edit";
  outlet: OutletLocationRecord | null;
  onClose: () => void;
  onSave: (payload: OutletLocationRecord) => void;
};