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

export type GenderRequirementCode = "ANY" | "MALE" | "FEMALE";

export type OutletSkillCode =
  | "DW"
  | "KH"
  | "CS"
  | "SV"
  | "CL"
  | "RN"
  | "BR"
  | "PR"
  | "PK"
  | "SR";

/**
 * Strongly-typed operating slot (no `any`)
 */
export type OperatingSlot = {
  day?: string;
  start_time?: string;
  end_time?: string;
  label?: string;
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

  /* =========================================================
     NEW FIELDS (MVP SAFE + BACKWARD COMPATIBLE)
     ========================================================= */

  address?: string;

  // FIXED: now supports multiple days
  operating_days?: string[];

  operating_start_time?: string;
  operating_end_time?: string;

  required_workers?: number;

  // NEW (correct scalable model)
  required_skills?: string[];

  // ⚠️ TEMP BACKWARD COMP (REMOVE LATER)
  required_skill?: string;

  gender_requirement?: GenderRequirementCode | string;

  // Excel / ingestion enrichment
  raw_requirement_notes?: string[];

  // FIXED: strongly typed, no `any`
  operating_slots?: OperatingSlot[];

  source_notes?: string;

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