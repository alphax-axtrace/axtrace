/* ======================================================================
   src/lib/portal/resolveEffectiveApp.ts
   ====================================================================== */

import { APP_MODE_SUPPORT, type AppKey } from "@/components/portal/apps";

/**
 * Extract app from URL params
 */
function appFromParams(sp: URLSearchParams | null): string | null {
  if (!sp) return null;
  return sp.get("app");
}

/**
 * Normalize legacy / shorthand app names → valid AppKey
 */
function normalizeAppKey(app: string | null): AppKey | undefined {
  if (!app) return undefined;

  const value = app.trim().toLowerCase();

  switch (value) {
    case "finance":
      return "finance_flow";

    case "seo":
    case "ai_seo":
      return "seo_flow";

    default:
      return value as AppKey;
  }
}

/**
 * Resolve final app based on:
 * - URL
 * - tenant allowed apps
 * - demo / wechat overrides
 */
export function resolveEffectiveApp(
  sp: URLSearchParams | null,
  allowedApps: AppKey[],
  isDemoWechat: boolean
): AppKey | undefined {
  // 1️⃣ Read from URL
  const requestedRaw = appFromParams(sp);

  // 2️⃣ Normalize (IMPORTANT FIX)
  const requestedApp = normalizeAppKey(requestedRaw);

// 3️⃣ Validate known app first
// For unrestricted/demo tenants, allowedApps may be broad or fallback-ordered.
// URL app must win if it is a valid AxTrace app.
if (requestedApp && requestedApp in APP_MODE_SUPPORT) {
  if (allowedApps.length === 0 || allowedApps.includes(requestedApp)) {
    return requestedApp;
  }
}

  // 4️⃣ Demo + WeChat default (existing behavior)
  if (isDemoWechat && allowedApps.includes("scheduler")) {
    return "scheduler";
  }

  // 5️⃣ Fallback → first allowed app
  if (allowedApps.length > 0) {
    return allowedApps[0];
  }

  // 6️⃣ No valid app
  return undefined;
}