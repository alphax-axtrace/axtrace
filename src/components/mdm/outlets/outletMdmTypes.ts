export type LocationRecordStatus = "ACTIVE" | "INACTIVE";

export type CountryCode = "SG" | "MY" | "CN";

export type TimeZoneCode =
  | "Asia/Singapore"
  | "Asia/Kuala_Lumpur"
  | "Asia/Shanghai";

export type CodeLabelOption<TCode extends string = string> = {
  code: TCode;
  label: string;
};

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

  postal_district_code?: string;
  postal_district_label?: string;
  postal_district_confidence?: string;
  postal_district_source?: string;

  search_aliases: string[];

  loaded_at?: string;
  updated_at?: string;
};

export type OutletFormModalProps = {
  open: boolean;
  mode: "create" | "edit";
  outlet: OutletLocationRecord | null;
  onClose: () => void;
  onSave: (payload: OutletLocationRecord) => void;
};