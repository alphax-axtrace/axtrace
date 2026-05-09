import {
  isEnabledLanguage,
  type AppLanguage,
} from "@/i18n/languages";

export function resolveRequestedLocale(
  value?: string | null
): AppLanguage {
  const requested = String(value || "").trim();

  return isEnabledLanguage(requested)
    ? requested
    : "en";
}