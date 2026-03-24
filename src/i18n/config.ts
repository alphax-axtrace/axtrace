export const SUPPORTED_LANGUAGES = ["en", "zh-CN"] as const;

export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: AppLanguage = "en";
export const LANGUAGE_STORAGE_KEY = "axtrace.language";

export function normalizeLanguage(value?: string | null): AppLanguage {
  if (!value) return DEFAULT_LANGUAGE;

  const v = value.toLowerCase();

  if (v === "en" || v.startsWith("en-")) return "en";
  if (v === "zh-cn" || v === "zh" || v.startsWith("zh-")) return "zh-CN";

  return DEFAULT_LANGUAGE;
}