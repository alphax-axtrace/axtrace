/* ======================================================================
   src/i18n/tenantOverrides.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-01
   - ADD: tenant override types for i18n MVP
   - ADD: in-memory mock tenant overrides
   - ADD: safe getter for tenant + language override lookup
   - KEEP: no database dependency
   - KEEP: no any
   - KEEP: tenant isolation by explicit tenantId lookup only
   ====================================================================== */

import type { AppLanguage } from "./config";

export type TenantOverrideValue =
  | string
  | number
  | boolean
  | null
  | TenantOverrideMap
  | TenantOverrideValue[];

export type TenantOverrideMap = {
  [key: string]: TenantOverrideValue;
};

type TenantLanguageOverrideRegistry = Partial<
  Record<AppLanguage, TenantOverrideMap>
>;

const MOCK_TENANT_OVERRIDES: Record<string, TenantLanguageOverrideRegistry> = {
  infinix: {
    en: {
      scheduler: {
        boardUI: {
          worker: "Crew",
        },
      },
    },
  },
};

function normalizeTenantId(tenantId: string | null | undefined): string {
  return String(tenantId ?? "")
    .trim()
    .toLowerCase();
}

export function getTenantOverrides(
  tenantId: string | null | undefined,
  lang: AppLanguage
): TenantOverrideMap | null {
  const normalizedTenantId = normalizeTenantId(tenantId);

  if (!normalizedTenantId) {
    return null;
  }

  return MOCK_TENANT_OVERRIDES[normalizedTenantId]?.[lang] ?? null;
}