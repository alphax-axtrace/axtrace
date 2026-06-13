export type QuickLoadPayRateOption = {
  value: string;
  label: string;
};

const PAY_RATE_OPTIONS: Record<string, QuickLoadPayRateOption[]> = {
  infinix: [
    { value: "7.50", label: "7.50" },
    { value: "8", label: "8.00" },
    { value: "8.50", label: "8.50" },
    { value: "9", label: "9.00" },
    { value: "10", label: "10.00" },
    { value: "12", label: "12.00" },
  ],
};

export function getQuickLoadPayRateOptions(
  tenantId: string,
): QuickLoadPayRateOption[] {
  return PAY_RATE_OPTIONS[tenantId] ?? [];
}
