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

   2026-04-01
   - UPDATE: switch Phase 2 MVP to tenant override merge layer
   - REMOVE: translationOverrides runtime pipeline from provider
   - ADD: final merged dictionary via getTenantOverrides + mergeDictionaries
   - KEEP: tenantId support
   - KEEP: strict typing only (no any)
   - KEEP: backward compatibility for existing lang / setLang / dict / t / get contract

   2026-04-01 (react warning fix)
   - FIX: remove setState inside effect for client tenant sync
   - ADD: useSyncExternalStore-based client tenant snapshot
   - KEEP: browser tenant source aligned with tenantLabel parser
   ====================================================================== */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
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

import { mergeDictionaries } from "./mergeDictionaries";
import {
  getTenantOverrides,
  type TenantOverrideMap,
} from "./tenantOverrides";

import { parseTenantInfoFromBrowser } from "@/components/portal/tenantLabel";

/* ================= TYPES ================= */

type I18nContextValue = {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  dict: Dictionary;
  t: (key: string, vars?: Record<string, string | number>) => string;
  get: <T = DictionaryValue>(key: string) => T | undefined;

  tenantId: string | null;
  overrides: TenantOverrideMap;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getValueAtPath(source: unknown, key: string): unknown {
  const normalizedKey = key.trim();

  if (!normalizedKey) {
    return undefined;
  }

  const segments = normalizedKey.split(".");
  let current: unknown = source;

  for (const segment of segments) {
    if (!isRecord(current) || !(segment in current)) {
      return undefined;
    }

    current = current[segment];
  }

  return current;
}

function toTranslationString(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return null;
}

function readClientTenantId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const info = parseTenantInfoFromBrowser();
    const tenant = String(info.tenant || "").trim().toLowerCase();
    return tenant || null;
  } catch {
    return null;
  }
}

function subscribeClientTenant(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handler = () => {
    onStoreChange();
  };

  window.addEventListener("popstate", handler);
  window.addEventListener("hashchange", handler);

  return () => {
    window.removeEventListener("popstate", handler);
    window.removeEventListener("hashchange", handler);
  };
}

/* ================= PROVIDER ================= */

export function LanguageProvider({
  children,
  initialLanguage,
  tenantId: serverTenantId = null,
}: {
  children: React.ReactNode;
  initialLanguage?: AppLanguage;
  tenantId?: string | null;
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
   * Client-side tenant truth, aligned with tenantLabel.ts
   * SSR snapshot stays null and client snapshot updates after hydration
   * without using setState inside an effect.
   */
  const clientTenantId = useSyncExternalStore(
    subscribeClientTenant,
    readClientTenantId,
    () => null
  );

  /**
   * Final tenant source:
   * client browser truth wins over server hint
   */
  const effectiveTenantId = clientTenantId ?? serverTenantId ?? null;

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
   * Current base dictionary
   */
  const baseDict = useMemo<Dictionary>(() => {
    return DICTIONARIES[lang] ?? DICTIONARIES[DEFAULT_LANGUAGE];
  }, [lang]);

  /**
   * Tenant overrides for active tenant + language
   * MVP: in-memory mock source only
   */
  const overrides = useMemo<TenantOverrideMap>(() => {
    return getTenantOverrides(effectiveTenantId, lang) ?? {};
  }, [effectiveTenantId, lang]);

  /**
   * Final merged dictionary
   * Resolution:
   * tenant override -> base dictionary
   */
  const dict = useMemo<Dictionary>(() => {
    if (Object.keys(overrides).length === 0) {
      return baseDict;
    }

    return mergeDictionaries(
      baseDict as Record<string, unknown>,
      overrides as Record<string, unknown>
    ) as Dictionary;
  }, [baseDict, overrides]);

  /**
   * Generic getter for strings, arrays, nested objects, etc.
   * Override-aware through merged dictionary, with base fallback safety.
   */
  const get = useCallback(
    <T = DictionaryValue,>(key: string): T | undefined => {
      const mergedValue = getValueAtPath(dict, key);

      if (mergedValue !== undefined) {
        return mergedValue as T;
      }

      const baseValue = getValueAtPath(baseDict, key);

      if (baseValue !== undefined) {
        return baseValue as T;
      }

      return undefined;
    },
    [dict, baseDict]
  );

  /**
   * String translator
   * Falls back to base dictionary, then raw key
   */
const t = useCallback(
  (
    key: string,
    vars?: Record<string, string | number>
  ): string => {
    const mergedValue = getValueAtPath(dict, key);
    const mergedText = toTranslationString(mergedValue);

    const template =
      mergedText ??
      toTranslationString(getValueAtPath(baseDict, key)) ??
      key;

    if (!vars) {
      return template;
    }

    return template.replace(/\{\{(.*?)\}\}/g, (_, k) => {
      const value = vars[k.trim()];
      return value !== undefined ? String(value) : "";
    });
  },
  [dict, baseDict]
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
      tenantId: effectiveTenantId,
      overrides,
      languages,
    }),
    [lang, setLang, dict, t, get, effectiveTenantId, overrides, languages]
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