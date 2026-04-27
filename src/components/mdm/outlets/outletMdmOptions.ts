import type {
  CodeLabelOption,
  CountryCode,
  LocationRecordStatus,
  TimeZoneCode,
} from "./outletMdmTypes";

type I18nOption<TCode extends string> = CodeLabelOption<TCode> & {
  labelKey: string;
};

export const LOCATION_STATUS_OPTIONS: I18nOption<LocationRecordStatus>[] = [
  {
    code: "ACTIVE",
    label: "Active",
    labelKey: "scheduler.mdm.status.active",
  },
  {
    code: "INACTIVE",
    label: "Inactive",
    labelKey: "scheduler.mdm.status.inactive",
  },
];

export const COUNTRY_OPTIONS: I18nOption<CountryCode>[] = [
  {
    code: "SG",
    label: "Singapore",
    labelKey: "scheduler.mdm.country.sg",
  },
  {
    code: "MY",
    label: "Malaysia",
    labelKey: "scheduler.mdm.country.my",
  },
  {
    code: "CN",
    label: "China",
    labelKey: "scheduler.mdm.country.cn",
  },
];

export const TIMEZONE_OPTIONS: I18nOption<TimeZoneCode>[] = [
  {
    code: "Asia/Singapore",
    label: "Asia/Singapore",
    labelKey: "scheduler.mdm.timezone.sg",
  },
  {
    code: "Asia/Kuala_Lumpur",
    label: "Asia/Kuala_Lumpur",
    labelKey: "scheduler.mdm.timezone.my",
  },
  {
    code: "Asia/Shanghai",
    label: "Asia/Shanghai",
    labelKey: "scheduler.mdm.timezone.cn",
  },
];