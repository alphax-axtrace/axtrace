import type {
  CodeLabelOption,
  CountryCode,
  GenderRequirementCode,
  LocationRecordStatus,
  OutletSkillCode,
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
    labelKey: "scheduler.mdm.outlets.country.sg",
  },
  {
    code: "MY",
    label: "Malaysia",
    labelKey: "scheduler.mdm.outlets.country.my",
  },
  {
    code: "CN",
    label: "China",
    labelKey: "scheduler.mdm.outlets.country.cn",
  },
];

export const TIMEZONE_OPTIONS: I18nOption<TimeZoneCode>[] = [
  {
    code: "Asia/Singapore",
    label: "Asia/Singapore",
    labelKey: "scheduler.mdm.outlets.timezone.sg",
  },
  {
    code: "Asia/Kuala_Lumpur",
    label: "Asia/Kuala_Lumpur",
    labelKey: "scheduler.mdm.outlets.timezone.my",
  },
  {
    code: "Asia/Shanghai",
    label: "Asia/Shanghai",
    labelKey: "scheduler.mdm.outlets.timezone.cn",
  },
];

export const GENDER_REQUIREMENT_OPTIONS: I18nOption<GenderRequirementCode>[] = [
  {
    code: "MALE_N_FEMALE",
    label: "Any",
    labelKey: "scheduler.mdm.gender.any",
  },
  {
    code: "MALE",
    label: "Male",
    labelKey: "scheduler.mdm.gender.male",
  },
  {
    code: "FEMALE",
    label: "Female",
    labelKey: "scheduler.mdm.gender.female",
  },
];
export const OUTLET_SKILL_OPTIONS: I18nOption<OutletSkillCode>[] = [
  {
    code: "DW",
    label: "Dishwashing",
    labelKey: "scheduler.mdm.skills.dw",
  },
  {
    code: "KH",
    label: "Kitchen Helper",
    labelKey: "scheduler.mdm.skills.kh",
  },
  {
    code: "SC",
    label: "Service",
    labelKey: "scheduler.mdm.skills.sc",
  },
  {
    code: "CC",
    label: "Cleaning",
    labelKey: "scheduler.mdm.skills.cc",
  },
  {
    code: "GW",
    label: "Glass Washing",
    labelKey: "scheduler.mdm.skills.gw",
  },
];