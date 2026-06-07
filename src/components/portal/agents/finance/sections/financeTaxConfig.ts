export type FinanceTaxRateOption = {
  entity: string;
  displayName: string;
  taxCode: string;
  taxRate: number;
  isActive: boolean;
};

export const DEFAULT_FINANCE_TAX_RATES: FinanceTaxRateOption[] = [
  // SG
  {
    entity: "SG",
    displayName: "Standard-Rated Purchases",
    taxCode: "SG_STANDARD_PURCHASES",
    taxRate: 9,
    isActive: true,
  },
  {
    entity: "SG",
    displayName: "Standard-Rated Supplies",
    taxCode: "SG_STANDARD_SUPPLIES",
    taxRate: 9,
    isActive: true,
  },
  {
    entity: "SG",
    displayName: "Out Of Scope Purchases",
    taxCode: "SG_OUT_OF_SCOPE_PURCHASES",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "SG",
    displayName: "Out Of Scope Supplies",
    taxCode: "SG_OUT_OF_SCOPE_SUPPLIES",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "SG",
    displayName: "No Tax",
    taxCode: "SG_NO_TAX",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "SG",
    displayName: "Zero-Rated Purchases",
    taxCode: "SG_ZERO_RATED_PURCHASES",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "SG",
    displayName: "Zero-Rated Supplies",
    taxCode: "SG_ZERO_RATED_SUPPLIES",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "SG",
    displayName: "Exempted Purchases",
    taxCode: "SG_EXEMPTED_PURCHASES",
    taxRate: 0,
    isActive: true,
  },

  // MY
  {
    entity: "MY",
    displayName: "SST - 6%",
    taxCode: "MY_SST_6",
    taxRate: 6,
    isActive: true,
  },
  {
    entity: "MY",
    displayName: "SST - 8%",
    taxCode: "MY_SST_8",
    taxRate: 8,
    isActive: true,
  },
  {
    entity: "MY",
    displayName: "No Tax",
    taxCode: "MY_NO_TAX",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "MY",
    displayName: "Tax Exempt",
    taxCode: "MY_TAX_EXEMPT",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "MY",
    displayName: "Tax on Purchases",
    taxCode: "MY_TAX_ON_PURCHASES",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "MY",
    displayName: "Tax on Sales",
    taxCode: "MY_TAX_ON_SALES",
    taxRate: 0,
    isActive: true,
  },

  // CN
  {
    entity: "CN",
    displayName: "增值税 - 进项 5%",
    taxCode: "CN_VAT_INPUT_5",
    taxRate: 5,
    isActive: true,
  },
  {
    entity: "CN",
    displayName: "增值税 - 进项 6%",
    taxCode: "CN_VAT_INPUT_6",
    taxRate: 6,
    isActive: true,
  },
  {
    entity: "CN",
    displayName: "增值税 13%",
    taxCode: "CN_VAT_13",
    taxRate: 13,
    isActive: true,
  },
  {
    entity: "CN",
    displayName: "Tax Exempt",
    taxCode: "CN_TAX_EXEMPT",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "CN",
    displayName: "Tax on Purchases",
    taxCode: "CN_TAX_ON_PURCHASES",
    taxRate: 0,
    isActive: true,
  },
  {
    entity: "CN",
    displayName: "Tax on Sales",
    taxCode: "CN_TAX_ON_SALES",
    taxRate: 0,
    isActive: true,
  },
];

export function getFinanceTaxRatesForEntity(
  entity: string,
): FinanceTaxRateOption[] {
  const normalized = entity.trim().toUpperCase();

  return DEFAULT_FINANCE_TAX_RATES.filter(
    (item) =>
      item.isActive &&
      item.entity.toUpperCase() === normalized,
  );
}

export function getFinanceTaxRateByCode(
  taxCode: string,
): FinanceTaxRateOption | null {
  const normalized = taxCode.trim().toUpperCase();

  return (
    DEFAULT_FINANCE_TAX_RATES.find(
      (item) =>
        item.taxCode.toUpperCase() === normalized,
    ) ?? null
  );
}