export type DisplayDateFormat = "dd/mm/yyyy" | "dd-mm-yyyy" | "yyyy-mm-dd";

const DISPLAY_DATE_FORMAT_BY_LOCALE: Record<string, DisplayDateFormat> = {
  en: "dd-mm-yyyy",
  "en-SG": "dd-mm-yyyy",
  "zh-CN": "yyyy-mm-dd",
  "ja-JP": "yyyy-mm-dd",
  "ms-MY": "dd-mm-yyyy",
  "th-TH": "dd-mm-yyyy",
};

export function formatDisplayDate(
  value: string | undefined | null,
  locale?: string,
  formatOverride?: DisplayDateFormat,
): string {
  if (!value) {
    return "-";
  }

  const [year, month, day] = value.split("-");

  if (!year || !month || !day) {
    return value;
  }

  const format =
    formatOverride ??
    (locale ? DISPLAY_DATE_FORMAT_BY_LOCALE[locale] : undefined) ??
    "dd/mm/yyyy";

  if (format === "yyyy-mm-dd") {
    return `${year}-${month}-${day}`;
  }

  if (format === "dd-mm-yyyy") {
    return `${day}-${month}-${year}`;
  }

  return `${day}/${month}/${year}`;
}
