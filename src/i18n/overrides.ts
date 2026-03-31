/* ======================================================================
   src/i18n/overrides.ts

   PURPOSE
   ----------------------------------------------------------------------
   Tenant-level translation override helpers for i18n dictionaries.

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - strict TypeScript
   - no any
   - additive only
   - supports tenant-scoped and language-scoped override filtering
   ====================================================================== */

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-31
   - FIX: export TranslationOverride
   - FIX: export TranslationOverrideMap
   - FIX: align buildTranslationOverrideMap signature with LanguageProvider
   - ADD: tenant-aware and language-aware override filtering
   ====================================================================== */

import type { AppLanguage } from "./config";

export type TranslationOverride = {
  tenantId?: string | null;
  language: AppLanguage;
  key: string;
  value: string;
};

export type TranslationOverrideMap = Partial<
  Record<AppLanguage, Record<string, string>>
>;

function normalizeTenantId(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;

  const normalized = value.trim().toLowerCase();
  return normalized.length > 0 ? normalized : null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function buildTranslationOverrideMap(
  overrides: readonly TranslationOverride[],
  tenantId?: string | null,
  lang?: AppLanguage
): TranslationOverrideMap {
  const map: TranslationOverrideMap = {};
  const currentTenantId = normalizeTenantId(tenantId);

  for (const item of overrides) {
    if (!isNonEmptyString(item.key)) continue;
    if (typeof item.value !== "string") continue;

    const itemTenantId = normalizeTenantId(item.tenantId);

    if (itemTenantId !== null && itemTenantId !== currentTenantId) {
      continue;
    }

    if (lang !== undefined && item.language !== lang) {
      continue;
    }

    const languageMap = map[item.language] ?? {};
    languageMap[item.key] = item.value;
    map[item.language] = languageMap;
  }

  return map;
}

export function getTranslationOverride(
  overrides: TranslationOverrideMap | undefined,
  lang: AppLanguage,
  key: string
): string | undefined {
  return overrides?.[lang]?.[key];
}