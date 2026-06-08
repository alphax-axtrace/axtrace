/* ======================================================================
   src/components/portal/agents/finance/financeAccountConfig.ts
   ====================================================================== */

export type FinanceAccountOption = {
  accountCategory: string;
  accountCode: string;
};

export type FinanceTenantAccountConfig = {
  defaultAccountCategory: string;
  accounts: FinanceAccountOption[];
};
export type FinanceEntityOption = {
  value: string;
  label: string;
  currency: string;
};

export const DEFAULT_FINANCE_ENTITIES: FinanceEntityOption[] = [
  {
    value: "SG",
    label: "Singapore",
    currency: "SGD",
  },
  {
    value: "MY",
    label: "Malaysia",
    currency: "MYR",
  },
  {
    value: "CN",
    label: "China",
    currency: "CNY",
  },
  {
    value: "US",
    label: "United States",
    currency: "USD",
  },
];
export type FinanceCurrencyOption = {
  value: string;
  label: string;
};

export const DEFAULT_FINANCE_CURRENCIES: FinanceCurrencyOption[] = [
  {
    value: "SGD",
    label: "SGD",
  },
  {
    value: "MYR",
    label: "MYR",
  },
  {
    value: "CNY",
    label: "CNY",
  },
  {
    value: "USD",
    label: "USD",
  },
];
export const DEFAULT_FINANCE_ACCOUNTS: FinanceAccountOption[] = [
  { accountCategory: "Revenue", accountCode: "Sales - Software" },
  { accountCategory: "Revenue", accountCode: "Sales - Hardware" },
  { accountCategory: "Revenue", accountCode: "Sales - Services Fees" },

  { accountCategory: "Other Income", accountCode: "Interest Income" },
  { accountCategory: "Other Income", accountCode: "Management Fees" },
  { accountCategory: "Other Income", accountCode: "Disbursement Income" },
  { accountCategory: "Other Income", accountCode: "Grant Received" },

  { accountCategory: "Direct Costs", accountCode: "Carriage Inwards" },
  {
    accountCategory: "Direct Costs",
    accountCode: "Contract Services - Project delivery",
  },
  { accountCategory: "Direct Costs", accountCode: "Direct Labour" },
  { accountCategory: "Direct Costs", accountCode: "Direct Materials" },
  { accountCategory: "Direct Costs", accountCode: "Discount Allowed" },
  { accountCategory: "Direct Costs", accountCode: "Packaging Fees" },
  { accountCategory: "Direct Costs", accountCode: "Import/Custom Fees" },

  { accountCategory: "Bank", accountCode: "OCBC SG - SGD" },
  { accountCategory: "Bank", accountCode: "OCBC SG - USD" },
  { accountCategory: "Bank", accountCode: "OCBC SG - CNH" },
  { accountCategory: "Bank", accountCode: "East West Bank" },
  { accountCategory: "Bank", accountCode: "OCBC MY - MYR" },
  { accountCategory: "Bank", accountCode: "OCBC MY - USD" },

  { accountCategory: "Bank Charges", accountCode: "Bank Charges" },

  { accountCategory: "Compliance Costs", accountCode: "Audit Fees" },
  { accountCategory: "Compliance Costs", accountCode: "Stamp Duty" },

  {
    accountCategory: "Corporate Tax Expenses",
    accountCode: "Corporate Income Tax Expenses",
  },

  { accountCategory: "Courier Charges", accountCode: "Courier Charges" },

  { accountCategory: "Depreciation", accountCode: "Depreciation" },

  { accountCategory: "Director Fees", accountCode: "Director Fees" },

  {
    accountCategory: "Employee Benefits",
    accountCode: "Insurance expenses",
  },
  {
    accountCategory: "Employee Benefits",
    accountCode: "Staff Welfare - Gift & Tokens",
  },
  {
    accountCategory: "Employee Benefits",
    accountCode: "Staff Welfare - Meal & Refreshment",
  },
  {
    accountCategory: "Employee Benefits",
    accountCode: "Staff Welfare - Medical Expenses",
  },
  {
    accountCategory: "Employee Benefits",
    accountCode: "Staff Welfare - Professional Subscription",
  },
  {
    accountCategory: "Employee Benefits",
    accountCode:
      "Staff Welfare - Recreation, Training & Events",
  },

  {
    accountCategory: "Expense",
    accountCode: "Expenses - unidentified",
  },

  {
    accountCategory: "Foreign Exchange",
    accountCode: "Foreign Exchange",
  },

  {
    accountCategory: "General Expenses",
    accountCode: "General Expenses",
  },

  {
    accountCategory: "Headcount Costs",
    accountCode: "Salaries & Wages",
  },
  {
    accountCategory: "Headcount Costs",
    accountCode: "Staff Allowance",
  },
  {
    accountCategory: "Headcount Costs",
    accountCode: "Staff Bonus / Incentives",
  },
  {
    accountCategory: "Headcount Costs",
    accountCode: "Statutory Contribution",
  },

  {
    accountCategory: "Interest Expenses",
    accountCode: "Interest Expenses",
  },

  {
    accountCategory: "Accrual - Expenses of 2025",
    accountCode: "Accrual - Expenses of 2025",
  },

  {
    accountCategory: "Accrual",
    accountCode: "Accrual",
  },

  {
    accountCategory: "Intercompany",
    accountCode:
      "Intercompany - Alpha X Innovation Sdn Bhd",
  },
  {
    accountCategory: "Intercompany",
    accountCode:
      "Intercompany - Alpha X Technology Pte Ltd",
  },
  {
    accountCategory: "Intercompany",
    accountCode:
      "Intercompany - Alpha X (US) Technology Pte Ltd",
  },
  {
    accountCategory: "Intercompany",
    accountCode:
      "Intercompany - Alpha X (Shanghai) Technology",
  },
  {
    accountCategory: "Intercompany",
    accountCode:
      "Intercompany - Alpha X (Taiwan) Technology",
  },
  {
    accountCategory: "Intercompany",
    accountCode: "Intercompany - SPIN (India)",
  },
  {
    accountCategory: "Intercompany",
    accountCode: "Alpha X Technology Limited",
  },

  {
    accountCategory: "Internal Fund Transfer",
    accountCode: "Internal Fund Transfer",
  },

  {
    accountCategory: "License Fee",
    accountCode: "License Fee",
  },

  {
    accountCategory: "Non-Current Liabilities",
    accountCode: "Leasing",
  },

  {
    accountCategory: "Marketing Expense",
    accountCode: "Marketing Expense",
  },
  {
    accountCategory: "Marketing Expense",
    accountCode: "Advertising Expenses",
  },

  {
    accountCategory: "Network & Server",
    accountCode: "Network & Server",
  },

  {
    accountCategory: "Office Supplies",
    accountCode: "Consumable Tools",
  },
  {
    accountCategory: "Office Supplies",
    accountCode: "Office Supplies",
  },
  {
    accountCategory: "Office Supplies",
    accountCode: "Printing & Stationery",
  },

  {
    accountCategory: "Professional & Consultancy Fees",
    accountCode: "Legal Fees",
  },
  {
    accountCategory: "Professional & Consultancy Fees",
    accountCode: "Professional & Consultancy Fees",
  },

  {
    accountCategory: "R&D Contract Services",
    accountCode: "R&D Contract Services",
  },

  {
    accountCategory: "R&D Intellectual Property",
    accountCode: "R&D Intellectual Property",
  },

  {
    accountCategory: "Realised Currency Gains",
    accountCode: "Realised Currency Gains",
  },

  {
    accountCategory: "Recruitment Related Fees",
    accountCode: "Recruitment Related Fees",
  },

  {
    accountCategory: "Registration Fee",
    accountCode: "Registration Fee",
  },

  {
    accountCategory: "Rental",
    accountCode: "Rental of Office",
  },

  {
    accountCategory: "Repair & Maintenance",
    accountCode: "Repair & Maintenance",
  },

  {
    accountCategory: "Current Liabilities",
    accountCode: "Short Term Loan",
  },
  {
    accountCategory: "Current Liabilities",
    accountCode: "Rounding",
  },

  {
    accountCategory: "Sales Expenses",
    accountCode:
      "Business Development Cost (Entertainment)",
  },
  {
    accountCategory: "Sales Expenses",
    accountCode: "Business Meals - International",
  },
  {
    accountCategory: "Sales Expenses",
    accountCode: "Business Meals - National",
  },
  {
    accountCategory: "Sales Expenses",
    accountCode: "Hampers & Gift",
  },

  {
    accountCategory: "Current Asset",
    accountCode: "Security Deposit",
  },
  {
    accountCategory: "Current Asset",
    accountCode: "Prepayment",
  },

  {
    accountCategory: "Small Value Assets",
    accountCode: "Small Value Assets",
  },

  {
    accountCategory: "Subscription Fee",
    accountCode: "Subscription Fee",
  },

  {
    accountCategory: "Tax Expenses (GST/SST/VAT)",
    accountCode: "Tax Expenses (GST/SST/VAT)",
  },

  {
    accountCategory: "Telecommunication",
    accountCode: "Telecommunication",
  },

  {
    accountCategory: "Penalty",
    accountCode: "Penalty",
  },

  {
    accountCategory: "Travelling Expenses",
    accountCode: "Accommodation - International",
  },
  {
    accountCategory: "Travelling Expenses",
    accountCode: "Accommodation - National",
  },
  {
    accountCategory: "Travelling Expenses",
    accountCode: "Personal Meals - International",
  },
  {
    accountCategory: "Travelling Expenses",
    accountCode: "Personal Meals - National",
  },
  {
    accountCategory: "Travelling Expenses",
    accountCode:
      "Transportation fee - International",
  },
  {
    accountCategory: "Travelling Expenses",
    accountCode: "Transportation fee - National",
  },

  {
    accountCategory: "Unrealised Currency Gains",
    accountCode: "Unrealised Currency Gains",
  },

  {
    accountCategory: "Upkeep of Office",
    accountCode: "Cleaning Fees",
  },
  {
    accountCategory: "Upkeep of Office",
    accountCode: "Upkeep of Offices",
  },

  {
    accountCategory: "Utilities",
    accountCode: "Electricity",
  },
  {
    accountCategory: "Utilities",
    accountCode: "Water",
  },

  {
    accountCategory: "Non-Current Asset",
    accountCode: "Renovation",
  },
];

const DEFAULT_FINANCE_TENANT_ACCOUNT_CONFIG: FinanceTenantAccountConfig =
  {
    defaultAccountCategory:
      "General Expenses",
    accounts:
      DEFAULT_FINANCE_ACCOUNTS,
  };

export const FINANCE_TENANT_ACCOUNT_CONFIG: Partial<
  Record<
    string,
    FinanceTenantAccountConfig
  >
> = {
  demo:
    DEFAULT_FINANCE_TENANT_ACCOUNT_CONFIG,
  alphaxtec:
    DEFAULT_FINANCE_TENANT_ACCOUNT_CONFIG,
};

export function getFinanceTenantAccountConfig(
  tenant?: string | null,
): FinanceTenantAccountConfig {
  const key = String(tenant || "")
    .trim()
    .toLowerCase();

  return (
    FINANCE_TENANT_ACCOUNT_CONFIG[key] ??
    DEFAULT_FINANCE_TENANT_ACCOUNT_CONFIG
  );
}

export function getFinanceAccountCategories(
  config: FinanceTenantAccountConfig,
): string[] {
  return Array.from(
    new Set(
      config.accounts.map(
        (item) =>
          item.accountCategory,
      ),
    ),
  );
}

export function getFinanceAccountCodesForAccountCategory(
  config: FinanceTenantAccountConfig,
  accountCategory: string,
): string[] {
  return config.accounts
    .filter(
      (item) =>
        item.accountCategory ===
        accountCategory,
    )
    .map(
      (item) => item.accountCode,
    );
}
export function getFinanceEntities(): FinanceEntityOption[] {
  return DEFAULT_FINANCE_ENTITIES;
}
export function getFinanceCurrencies(): FinanceCurrencyOption[] {
  return DEFAULT_FINANCE_CURRENCIES;
}