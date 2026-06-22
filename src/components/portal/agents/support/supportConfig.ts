/* ======================================================================
   src/components/portal/agents/support/supportConfig.ts
   ====================================================================== */

export type SupportCategoryOption = {
  value: string;
  labelKey: string;
};

export type SupportTenantConfig = {
  defaultCategory: string;
  defaultLocation: string;
  categories: SupportCategoryOption[];
  locations?: string[];
  customerFacingSupport?: boolean;
};

export const DEFAULT_SUPPORT_CATEGORIES: SupportCategoryOption[] = [
  {
    value: "general_support",
    labelKey: "supportHub.categories.general_support",
  },
  {
    value: "application",
    labelKey: "supportHub.categories.application",
  },
  {
    value: "integration",
    labelKey: "supportHub.categories.integration",
  },
  {
    value: "access",
    labelKey: "supportHub.categories.access",
  },
];

const DEFAULT_SUPPORT_TENANT_CONFIG: SupportTenantConfig = {
  defaultCategory: "general_support",
  defaultLocation: "SG",
  categories: DEFAULT_SUPPORT_CATEGORIES,
};

export const SUPPORT_TENANT_CONFIG: Partial<
  Record<string, SupportTenantConfig>
> = {
  demo: DEFAULT_SUPPORT_TENANT_CONFIG,

  alphaxtec: {
    defaultCategory: "scheduler",
    defaultLocation: "SG",
    locations: ["SG", "KL"],
    categories: [
      {
        value: "scheduler",
        labelKey: "supportHub.categories.scheduler",
      },
      {
        value: "sales_traction",
        labelKey: "supportHub.categories.sales_traction",
      },
      {
        value: "support_hub",
        labelKey: "supportHub.categories.support_hub",
      },
      {
        value: "platform",
        labelKey: "supportHub.categories.platform",
      },
      {
        value: "integration",
        labelKey: "supportHub.categories.integration",
      },
    ],
  },

  infinix: {
    defaultCategory: "scheduler",
    defaultLocation: "SG",
    categories: [
      {
        value: "scheduler",
        labelKey: "supportHub.categories.scheduler",
      },
      {
        value: "availability",
        labelKey: "supportHub.categories.availability",
      },
      {
        value: "whatsapp",
        labelKey: "supportHub.categories.whatsapp",
      },
      {
        value: "payroll",
        labelKey: "supportHub.categories.payroll",
      },
    ],
  },

  armstrong: {
    defaultCategory: "mes",
    defaultLocation: "AEM (JB)",
    locations: ["AEM (JB)", "AOC (Chang Chun)"],
    categories: [
      {
        value: "mes",
        labelKey: "supportHub.categories.mes",
      },
      {
        value: "integration",
        labelKey: "supportHub.categories.integration",
      },
      {
        value: "quality_validation",
        labelKey: "supportHub.categories.quality_validation",
      },
      {
        value: "control_tower",
        labelKey: "supportHub.categories.control_tower",
      },
      {
        value: "axtrace",
        labelKey: "supportHub.categories.axtrace",
      },
      {
        value: "support_hub",
        labelKey: "supportHub.categories.support_hub",
      },
    ],
  },
};

export function getSupportTenantConfig(
  tenant?: string | null,
): SupportTenantConfig {
  const key = String(tenant || "")
    .trim()
    .toLowerCase();

  return SUPPORT_TENANT_CONFIG[key] ?? DEFAULT_SUPPORT_TENANT_CONFIG;
}
