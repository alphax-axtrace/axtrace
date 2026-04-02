/* ======================================================================
   src/i18n/resolveTranslation.ts

   PURPOSE
   ----------------------------------------------------------------------
   Resolve translation values from dictionary with language fallback
   and optional tenant override support.
   ====================================================================== */

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-31
   - FIX: align TranslationOverrideMap access by language first, then key
   - KEEP: fallback language resolution behavior unchanged
   - KEEP: strict typing only
   - KEEP: no any
   ====================================================================== */

import { DEFAULT_LANGUAGE, type AppLanguage } from "./config";
import {
  DICTIONARIES,
  type Dictionary,
  type DictionaryValue,
} from "./dictionaries";
import { LANGUAGE_CONFIGS } from "./languages";
import {
  getTranslationOverride,
  type TranslationOverrideMap,
} from "./overrides";

function isDictionaryRecord(
  value: DictionaryValue | undefined
): value is Record<string, DictionaryValue> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getValueByPath(
  obj: Dictionary,
  path: string
): DictionaryValue | undefined {
  const parts = path.split(".");
  let current: DictionaryValue | undefined = obj;

  for (const part of parts) {
    if (!isDictionaryRecord(current)) {
      return undefined;
    }

    current = current[part];
  }

  return current;
}

export function getFallbackLanguage(lang: AppLanguage): AppLanguage {
  return LANGUAGE_CONFIGS[lang]?.fallback ?? DEFAULT_LANGUAGE;
}

export function resolveTranslationValue(args: {
  key: string;
  lang: AppLanguage;
  overrides?: TranslationOverrideMap;
}): DictionaryValue | undefined {
  const { key, lang, overrides } = args;

  const overrideValue = getTranslationOverride(overrides, lang, key);
  if (typeof overrideValue === "string") {
    return overrideValue;
  }

  const langDict = DICTIONARIES[lang] ?? DICTIONARIES[DEFAULT_LANGUAGE];
  const langValue = getValueByPath(langDict, key);
  if (langValue !== undefined) {
    return langValue;
  }

  const fallbackLang = getFallbackLanguage(lang);
  const fallbackDict =
    DICTIONARIES[fallbackLang] ?? DICTIONARIES[DEFAULT_LANGUAGE];
  const fallbackValue = getValueByPath(fallbackDict, key);
  if (fallbackValue !== undefined) {
    return fallbackValue;
  }

  return undefined;
}

export function resolveTranslationString(args: {
  key: string;
  lang: AppLanguage;
  overrides?: TranslationOverrideMap;
}): string {
  const value = resolveTranslationValue(args);
  return typeof value === "string" ? value : args.key;
}