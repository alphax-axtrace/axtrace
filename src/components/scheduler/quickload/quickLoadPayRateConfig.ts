export type QuickLoadPayRateOption = {
  value: string;
  label: string;
  color: string;
};

const PAY_RATE_OPTIONS: Record<string, QuickLoadPayRateOption[]> = {
  infinix: [
    { value: "7", label: "7", color: "#8B5E4E" },
    { value: "7.50", label: "7.50", color: "#A89E93" },
    { value: "8", label: "8", color: "#B99A5F" },
    { value: "8.5", label: "8.5", color: "#A89E93" },
    { value: "1", label: "1", color: "#B98491" },
    { value: "5", label: "5", color: "#FFA22E" },
    { value: "5.50", label: "5.50", color: "#6AA6EA" },
    { value: "6", label: "6", color: "#F56565" },
    { value: "6.50", label: "6.50", color: "#10B83E" },
    { value: "9", label: "9", color: "#F08B8B" },
    { value: "10", label: "10", color: "#3F9A49" },
    { value: "12", label: "12", color: "#10B83E" },
  ],
};

export function getQuickLoadPayRateOptions(
  tenantId: string,
): QuickLoadPayRateOption[] {
  return PAY_RATE_OPTIONS[tenantId] ?? [];
}
function normalizePayRateKey(
  value: number | string | undefined,
): string | null {
  const amount =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : NaN;

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return amount.toFixed(2);
}

export function getQuickLoadPayRateColor(
  tenantId: string,
  value: number | string | undefined,
): string | null {
  const key = normalizePayRateKey(value);

  if (key === null) {
    return null;
  }

  const option = getQuickLoadPayRateOptions(tenantId).find(
    (item) => normalizePayRateKey(item.value) === key,
  );

  return option?.color ?? null;
}
