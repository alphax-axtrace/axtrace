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

  // keep string for now (UI simple)
  operating_days?: string;

  operating_start_time?: string;
  operating_end_time?: string;

  // 🔥 FIXED TYPES
  required_workers?: number;

  // NEW (correct model)
  required_skills?: string[];

  // ⚠️ TEMP BACKWARD COMPAT (REMOVE LATER)
  required_skill?: string;

  gender_requirement?: string;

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