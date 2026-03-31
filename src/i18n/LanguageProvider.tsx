"use client";

/* ======================================================================
   src/i18n/LanguageProvider.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: multilingual provider for en / zh-CN
   - ADD: nested translation via t("a.b.c")

   2026-03-23 (fix round 1)
   - FIX: remove browser detection during render (hydration-safe)
   - FIX: initialize language from server (initialLanguage)

   2026-03-23 (fix round 2)
   - FIX: remove setState inside useEffect (React warning)

   2026-03-23 (fix round 3)
   - FIX: remove external mutable variable (React purity rule)

   2026-03-23 (final)
   - FIX: React Compiler memo warning
   - ADD: stable setLang via useCallback
   - ADD: stable t() via useCallback
   - ADD: proper dependency alignment for useMemo
   - RESULT: production-safe, mobile-safe, compiler-clean implementation

   2026-03-23 (modular dictionaries)
   - UPDATE: replace direct en / zh-CN imports with centralized DICTIONARIES registry
   - UPDATE: use shared Dictionary / DictionaryValue types from dictionaries registry
   - NOTE: first render uses server-passed language only to avoid hydration mismatch

   2026-03-31
   - KEEP: full backward compatibility for existing callers
   - ADD: optional tenantId and translationOverrides support
   - ADD: override-aware translation resolution
   - ADD: languages list in context for future language switcher usage
   - KEEP: existing lang / setLang / dict / t / get contract unchanged
   - KEEP: strict typing only (no any)
   ====================================================================== */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  DICTIONARIES,
  type Dictionary,
  type DictionaryValue,
} from "./dictionaries";

import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  normalizeLanguage,
} from "./config";

import {
  LANGUAGE_CONFIGS,
  getEnabledLanguages,
  type LanguageConfig,
} from "./languages";

import {
  buildTranslationOverrideMap,
  type TranslationOverride,
  type TranslationOverrideMap,
} from "./overrides";

import {
  resolveTranslationString,
  resolveTranslationValue,
} from "./resolveTranslation";

/* ================= TYPES ================= */

type I18nContextValue = {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  dict: Dictionary;
  t: (key: string) => string;
  get: <T = DictionaryValue>(key: string) => T | undefined;

  /**
   * ADDITIVE ONLY:
   * Existing consumers do not need these fields,
   * but future translation-admin / language-switcher flows can use them.
   */
  tenantId: string | null;
  overrides: TranslationOverrideMap;
  languages: LanguageConfig[];
};

/* ================= DATA ================= */

const I18nContext = createContext<I18nContextValue | null>(null);

/* ================= HELPERS ================= */

function persistLanguage(lang: AppLanguage): void {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);

  document.cookie = `ax_lang=${encodeURIComponent(
    lang
  )}; path=/; max-age=31536000; samesite=lax`;
}

/* ================= PROVIDER ================= */

export function LanguageProvider({
  children,
  initialLanguage,
  tenantId = null,
  translationOverrides = [],
}: {
  children: React.ReactNode;
  initialLanguage?: AppLanguage;
  tenantId?: string | null;
  translationOverrides?: readonly TranslationOverride[];
}) {
  /**
   * CRITICAL:
   * Use server-provided language only for initial render
   * → avoids hydration mismatch on mobile Safari
   */
  const [lang, setLangState] = useState<AppLanguage>(() =>
    normalizeLanguage(initialLanguage ?? DEFAULT_LANGUAGE)
  );

  /**
   * Side effects only (safe)
   */
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }

    persistLanguage(lang);
  }, [lang]);

  /**
   * Stable setter
   */
  const setLang = useCallback((next: AppLanguage) => {
    const normalized = normalizeLanguage(next);

    /**
     * Backward compatible:
     * if language exists in config and is disabled, ignore.
     * existing en / zh-CN remain enabled by default.
     */
    const config = LANGUAGE_CONFIGS[normalized];
    if (config && !config.enabled) {
      return;
    }

    setLangState((prev) => {
      if (prev === normalized) return prev;
      return normalized;
    });
  }, []);

  /**
   * Current dictionary
   */
  const dict = DICTIONARIES[lang] ?? DICTIONARIES[DEFAULT_LANGUAGE];

  /**
   * Published runtime overrides for active tenant + language
   */
  const overrides = useMemo<TranslationOverrideMap>(() => {
    return buildTranslationOverrideMap(translationOverrides, tenantId, lang);
  }, [translationOverrides, tenantId, lang]);

  /**
   * Generic getter for strings, arrays, nested objects, etc.
   * Now override-aware, but still returns same shape as before.
   */
  const get = useCallback(
    <T = DictionaryValue,>(key: string): T | undefined => {
      return resolveTranslationValue({
        key,
        lang,
        overrides,
      }) as T | undefined;
    },
    [lang, overrides]
  );

  /**
   * String translator
   * Falls back to the raw key if the resolved value is not a string
   */
  const t = useCallback(
    (key: string): string => {
      return resolveTranslationString({
        key,
        lang,
        overrides,
      });
    },
    [lang, overrides]
  );

  /**
   * Enabled languages for future switcher usage
   */
  const languages = useMemo<LanguageConfig[]>(() => {
    return getEnabledLanguages();
  }, []);

  /**
   * Memoized context value
   */
  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      dict,
      t,
      get,
      tenantId,
      overrides,
      languages,
    }),
    [lang, setLang, dict, t, get, tenantId, overrides, languages]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/* ================= HOOK ================= */

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);

  if (!ctx) {
    throw new Error("useI18n must be used inside LanguageProvider");
  }

  return ctx;
}