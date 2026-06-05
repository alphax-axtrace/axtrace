/* ======================================================================
   src/i18n/config.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-31
   - KEEP: existing en / zh-CN support fully backward compatible
   - ADD: optional future-ready language codes (ms-MY, th-TH)
   - KEEP: DEFAULT_LANGUAGE remains "en"
   - KEEP: normalizeLanguage still resolves en / zh-CN exactly as before
   - FIX: typo in DEFAULT_LANGUAGE return path
   - ADD: graceful normalization for future SEA language rollout
   ====================================================================== */

export const SUPPORTED_LANGUAGES = [
  "en",
  "zh-CN",
  "ms-MY",
  "th-TH",
  "ja-JP",
] as const;

export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: AppLanguage = "en";
export const LANGUAGE_STORAGE_KEY = "axtrace.language";

export function normalizeLanguage(value?: string | null): AppLanguage {
  if (!value) return DEFAULT_LANGUAGE;

  const v = value.trim().toLowerCase();

  if (v === "en" || v.startsWith("en-")) return "en";
  if (v === "zh-cn" || v === "zh" || v.startsWith("zh-")) return "zh-CN";

  if (v === "ms-my" || v === "ms" || v.startsWith("ms-")) return "ms-MY";
  if (v === "th-th" || v === "th" || v.startsWith("th-")) return "th-TH";
  if (v === "ja-jp" || v === "ja" || v.startsWith("ja-")) return "ja-JP";
  
  return DEFAULT_LANGUAGE;
}