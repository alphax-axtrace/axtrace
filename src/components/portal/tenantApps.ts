/* ======================================================================
   src/components/portal/tenantApps.ts
   ====================================================================== */

import type { AppKey } from "./apps";

/**
 * Tenant-specific allowed app list
 *
 * MUST align with sidebar + registry
 */
export const TENANT_ALLOWED_APPS: Partial<Record<string, AppKey[]>> = {
  infinix: [
    "scheduler",
    "hr",
    "workforce_insight",
    "claims",
    "finance_flow",
    "tracey",
  ],

  // keep others unrestricted for now
  // demo, alphaxtec → fallback to ALL
};

/**
 * Resolve allowed apps for a tenant.
 *
 * Behavior:
 * - Unknown tenant → return empty list (means NO restriction)
 */
export function getAllowedAppsForTenant(
  tenant?: string | null
): AppKey[] {
  const key = (tenant || "").trim().toLowerCase();

  if (!key) {
    return [];
  }

  return TENANT_ALLOWED_APPS[key] ?? [];
}