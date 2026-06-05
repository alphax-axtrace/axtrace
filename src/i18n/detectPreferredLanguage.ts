/* ======================================================================
   src/i18n/detectPreferredLanguage.ts

   PURPOSE
   ----------------------------------------------------------------------
   Detect the user's preferred language from browser/device settings.

   IMPORTANT
   ----------------------------------------------------------------------
   This does NOT replace AxTrace existing i18n.
   It is only a tiny helper for initial preference detection.

   DESIGN
   ----------------------------------------------------------------------
   - SSR safe
   - additive-only
   ====================================================================== */

export type PreferredLanguage =
  | "en"
  | "zh-CN"
  | "ms-MY"
  | "th-TH"
  | "ja-JP";

export function detectPreferredLanguage(): PreferredLanguage {
  if (typeof navigator === "undefined") {
    return "en";
  }

  const language =
    navigator.language ||
    navigator.languages?.[0] ||
    "en";

  const normalized = language.toLowerCase();

if (normalized.startsWith("zh")) return "zh-CN";
if (normalized.startsWith("ms")) return "ms-MY";
if (normalized.startsWith("th")) return "th-TH";
if (normalized.startsWith("ja")) return "ja-JP";

return "en";
}