/* ======================================================================
   src/components/portal/tenantApps.ts
   --------------------------------------------------------------
   CHANGELOG (2026-03-09 +08:00)

   - ✅ NEW: Tenant → App visibility mapping for portal sidebar
   - Allows different tenants to see different agents

   Current policy:

   infinix
   - Scheduler Agent only

   alphaxtec
   - All agents visible

   demo
   - All agents visible

   Implementation design:

   - Only tenants explicitly listed in TENANT_ALLOWED_APPS
     will be restricted.

   - Tenants NOT listed will fallback to "all apps visible".

   - This keeps backward compatibility with existing tenants.

   Used by:
   - Sidebar.tsx
   - (future) PortalRoot.tsx guard for direct URL access
   ====================================================================== */

import type { AppKey } from "./apps";

/**
 * Tenant-specific allowed app list
 *
 * If a tenant exists in this map,
 * only the listed apps will be visible.
 */
export const TENANT_ALLOWED_APPS: Partial<Record<string, AppKey[]>> = {
  infinix: ["scheduler", "workforce_insight"],
};

/**
 * Resolve allowed apps for a tenant.
 *
 * Behavior:
 * - Unknown tenant → return empty list
 *   (caller should treat this as "no restriction")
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