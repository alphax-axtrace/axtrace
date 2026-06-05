/* ======================================================================
   src/i18n/languages.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-31
   - ADD: central language configuration registry
   - KEEP: full backward compatibility with existing en / zh-CN setup
   - ADD: future-ready ms-MY / th-TH entries
   - KEEP: no breaking changes to existing language resolution logic
   - KEEP: strict typing only (no any)

   2026-04-12
   - FIX: enable ms-MY for active usage (language switch support)
   ====================================================================== */

export type { AppLanguage } from "./config";
import type { AppLanguage } from "./config";

export type LanguageConfig = {
  code: AppLanguage;
  label: string;
  nativeLabel: string;
  enabled: boolean;
  editableByTenant: boolean;
  fallback: AppLanguage;
};

export const LANGUAGE_CONFIGS: Record<AppLanguage, LanguageConfig> = {
  en: {
    code: "en",
    label: "English",
    nativeLabel: "English",
    enabled: true,
    editableByTenant: false,
    fallback: "en",
  },
  "zh-CN": {
    code: "zh-CN",
    label: "Chinese (Simplified)",
    nativeLabel: "简体中文",
    enabled: true,
    editableByTenant: true,
    fallback: "en",
  },
  "ms-MY": {
    code: "ms-MY",
    label: "Malay",
    nativeLabel: "Bahasa Melayu",
    enabled: true, // ✅ FIXED
    editableByTenant: true,
    fallback: "en",
  },
  "th-TH": {
    code: "th-TH",
    label: "Thai",
    nativeLabel: "ไทย",
    enabled: true,
    editableByTenant: true,
    fallback: "en",
  },
  "ja-JP": {
    code: "ja-JP",
    label: "Japanese",
    nativeLabel: "日本語",
    enabled: true,
    editableByTenant: true,
    fallback: "en",
  },
};

export function getEnabledLanguages(): LanguageConfig[] {
  return Object.values(LANGUAGE_CONFIGS).filter((item) => item.enabled);
}

export function isEnabledLanguage(
  value: string | null | undefined
): value is AppLanguage {
  if (!value) return false;

  return getEnabledLanguages().some((item) => item.code === value);
}