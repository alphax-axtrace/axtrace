/* ======================================================================
   src/components/portal/tenantApps.ts
   ====================================================================== */

import type { AppKey } from "./apps";
import { TENANT_POLICY } from "./tenantPolicy";

/**
 * Resolve allowed apps for a tenant.
 *
 * Important:
 * - Known tenant must follow TENANT_POLICY strictly
 * - Unknown tenant returns [] so caller can decide deny/fallback
 */
export function getAllowedAppsForTenant(
  tenant?: string | null
): AppKey[] {
  const key = (tenant || "").trim().toLowerCase();

  if (!key) {
    return [];
  }

  return TENANT_POLICY[key] ?? [];
}