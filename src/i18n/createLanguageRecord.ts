/* ======================================================================
   src/i18n/createLanguageRecord.ts

   PURPOSE
   ----------------------------------------------------------------------
   Reusable helper to build fully-typed language maps for AppLanguage.

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - strict TypeScript
   - no any
   - eliminates repeated ms-MY / th-TH fallback duplication
   - keeps en / zh-CN authoring simple
   - future-ready for more languages
   ====================================================================== */

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-31
   - ADD: createLanguageRecord helper
   - ADD: createEnglishFallbackLanguageRecord helper
   - KEEP: strict typing only
   ====================================================================== */

import {
  SUPPORTED_LANGUAGES,
  type AppLanguage,
  DEFAULT_LANGUAGE,
} from "./config";
import { LANGUAGE_CONFIGS } from "./languages";

type PartialLanguageSeed<T> = Partial<Record<AppLanguage, T>>;

function getFallbackLanguage(lang: AppLanguage): AppLanguage {
  return LANGUAGE_CONFIGS[lang]?.fallback ?? DEFAULT_LANGUAGE;
}

export function createLanguageRecord<T>(
  seed: PartialLanguageSeed<T>,
  defaultLanguage: AppLanguage = DEFAULT_LANGUAGE
): Record<AppLanguage, T> {
  const defaultValue = seed[defaultLanguage];

  if (defaultValue === undefined) {
    throw new Error(
      `createLanguageRecord: missing seed content for default language "${defaultLanguage}".`
    );
  }

  const result = {} as Record<AppLanguage, T>;

  for (const lang of SUPPORTED_LANGUAGES) {
    const directValue = seed[lang];
    if (directValue !== undefined) {
      result[lang] = directValue;
      continue;
    }

    const fallbackLanguage = getFallbackLanguage(lang);
    const fallbackValue = seed[fallbackLanguage];

    if (fallbackValue !== undefined) {
      result[lang] = fallbackValue;
      continue;
    }

    result[lang] = defaultValue;
  }

  return result;
}

export function createEnglishFallbackLanguageRecord<T>(seed: {
  en: T;
  "zh-CN"?: T;
  "ms-MY"?: T;
  "th-TH"?: T;
  "ja-JP"?: T;
}): Record<AppLanguage, T> {
  return createLanguageRecord(seed, "en");
}