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

export const GENDER_REQUIREMENT_OPTIONS: I18nOption<GenderRequirementCode>[] = [
  {
    code: "ANY",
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
  {
    code: "male & female",
    label: "Male & Female",
    labelKey: "scheduler.mdm.gender.anyMixed",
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
    code: "CS",
    label: "Cashier",
    labelKey: "scheduler.mdm.skills.cs",
  },
  {
    code: "SV",
    label: "Service",
    labelKey: "scheduler.mdm.skills.sv",
  },
  {
    code: "CL",
    label: "Cleaning",
    labelKey: "scheduler.mdm.skills.cl",
  },
  {
    code: "RN",
    label: "Runner",
    labelKey: "scheduler.mdm.skills.rn",
  },
  {
    code: "BR",
    label: "Barista",
    labelKey: "scheduler.mdm.skills.br",
  },
  {
    code: "PR",
    label: "Prep",
    labelKey: "scheduler.mdm.skills.pr",
  },
  {
    code: "PK",
    label: "Packing",
    labelKey: "scheduler.mdm.skills.pk",
  },
  {
    code: "SR",
    label: "Stock Replenishment",
    labelKey: "scheduler.mdm.skills.sr",
  },
  {
    code: "GW",
    label: "Glass Washing",
    labelKey: "scheduler.mdm.skills.gw",
  },
];