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

/* ================= TYPES ================= */

type I18nContextValue = {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  dict: Dictionary;
  t: (key: string) => string;
  get: <T = DictionaryValue>(key: string) => T | undefined;
};

/* ================= DATA ================= */

const I18nContext = createContext<I18nContextValue | null>(null);

/* ================= HELPERS ================= */

function getValueByPath(
  obj: Dictionary,
  path: string
): DictionaryValue | undefined {
  return path.split(".").reduce<DictionaryValue | undefined>((acc, part) => {
    if (
      acc &&
      typeof acc === "object" &&
      !Array.isArray(acc) &&
      part in acc
    ) {
      return (acc as Record<string, DictionaryValue>)[part];
    }

    return undefined;
  }, obj);
}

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
}: {
  children: React.ReactNode;
  initialLanguage?: AppLanguage;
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
   * Generic getter for strings, arrays, nested objects, etc.
   */
  const get = useCallback(
    <T = DictionaryValue,>(key: string): T | undefined => {
      return getValueByPath(dict, key) as T | undefined;
    },
    [dict]
  );

  /**
   * String translator
   * Falls back to the raw key if the value is not a string
   */
  const t = useCallback(
    (key: string): string => {
      const value = getValueByPath(dict, key);
      return typeof value === "string" ? value : key;
    },
    [dict]
  );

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
    }),
    [lang, setLang, dict, t, get]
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