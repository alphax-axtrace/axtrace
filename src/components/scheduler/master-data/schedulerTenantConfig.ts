/* ======================================================================
   src/components/scheduler/master-data/schedulerTenantConfig.ts
   ====================================================================== */

export type SchedulerConfigOption = {
  value: string;
  labelKey: string;
};

export type SchedulerTenantConfig = {
  skills: SchedulerConfigOption[];
  employers: string[];
  permitTypes: SchedulerConfigOption[];
  paymentTypes: SchedulerConfigOption[];
  schools: string[];
};

const DEFAULT_SCHEDULER_TENANT_CONFIG: SchedulerTenantConfig = {
  skills: [
    { value: "DW", labelKey: "scheduler.masterData.skills.dw" },
    { value: "KH", labelKey: "scheduler.masterData.skills.kh" },
    { value: "CC", labelKey: "scheduler.masterData.skills.cc" },
    { value: "GW", labelKey: "scheduler.masterData.skills.gw" },
  ],
  employers: ["DA", "IFM", "IHM"],
  permitTypes: [
    { value: "WP", labelKey: "scheduler.masterData.permitTypes.wp" },
    { value: "SP", labelKey: "scheduler.masterData.permitTypes.sp" },
    { value: "EP", labelKey: "scheduler.masterData.permitTypes.ep" },
    { value: "TWP", labelKey: "scheduler.masterData.permitTypes.twp" },
    { value: "PR", labelKey: "scheduler.masterData.permitTypes.pr" },
    { value: "LOC", labelKey: "scheduler.masterData.permitTypes.loc" },
    { value: "LTVP", labelKey: "scheduler.masterData.permitTypes.ltvp" },
    { value: "HSS", labelKey: "scheduler.masterData.permitTypes.hss" },
  ],
  paymentTypes: [
    { value: "Cash", labelKey: "scheduler.masterData.paymentTypes.cash" },
    { value: "Bank", labelKey: "scheduler.masterData.paymentTypes.bank" },
    { value: "Payroll", labelKey: "scheduler.masterData.paymentTypes.payroll" },
    { value: "GIRO", labelKey: "scheduler.masterData.paymentTypes.giro" },
  ],
  schools: ["AAC", "LSBF", "SSTC", "Kaplan", "MDIS", "NA"],
};

export const SCHEDULER_TENANT_CONFIG: Partial<
  Record<string, SchedulerTenantConfig>
> = {
  demo: DEFAULT_SCHEDULER_TENANT_CONFIG,
  infinix: DEFAULT_SCHEDULER_TENANT_CONFIG,

  alphaxtec: {
    skills: [
      { value: "PM", labelKey: "scheduler.masterData.skills.pm" },
      { value: "BA", labelKey: "scheduler.masterData.skills.ba" },
      { value: "SA", labelKey: "scheduler.masterData.skills.sa" },
      { value: "FS", labelKey: "scheduler.masterData.skills.fs" },
      { value: "DEV", labelKey: "scheduler.masterData.skills.dev" },
      { value: "QA", labelKey: "scheduler.masterData.skills.qa" },
      { value: "CS", labelKey: "scheduler.masterData.skills.cs" },
      {
        value: "CONSULTANT",
        labelKey: "scheduler.masterData.skills.co",
      },
    ],
    employers: ["ALPHAXTEC"],
    permitTypes: DEFAULT_SCHEDULER_TENANT_CONFIG.permitTypes,
    paymentTypes: DEFAULT_SCHEDULER_TENANT_CONFIG.paymentTypes,
    schools: ["NTU", "NUS", "SMU", "SIM", "NAFA", "NA"],
  },

  armstrong: {
    skills: [
      { value: "OPERATOR", labelKey: "scheduler.masterData.skills.operator" },
      {
        value: "TECHNICIAN",
        labelKey: "scheduler.masterData.skills.technician",
      },
      { value: "QC", labelKey: "scheduler.masterData.skills.qc" },
      {
        value: "SUPERVISOR",
        labelKey: "scheduler.masterData.skills.supervisor",
      },
    ],
    employers: ["AOT", "ATS"],
    permitTypes: DEFAULT_SCHEDULER_TENANT_CONFIG.permitTypes,
    paymentTypes: DEFAULT_SCHEDULER_TENANT_CONFIG.paymentTypes,
    schools: [],
  },
};

export function getSchedulerTenantConfig(
  tenant?: string | null,
): SchedulerTenantConfig {
  const key = String(tenant || "")
    .trim()
    .toLowerCase();

  return SCHEDULER_TENANT_CONFIG[key] ?? DEFAULT_SCHEDULER_TENANT_CONFIG;
}
