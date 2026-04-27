/* ======================================================================
   src/lib/portal/resolveEffectiveApp.ts
   ====================================================================== */

import { APP_MODE_SUPPORT, type AppKey } from "@/components/portal/apps";

function appFromParams(sp: URLSearchParams | null): string | null {
  if (!sp) return null;
  return sp.get("app");
}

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

function isKnownApp(app: AppKey | undefined): app is AppKey {
  return Boolean(app && app in APP_MODE_SUPPORT);
}

export function resolveEffectiveApp(
  sp: URLSearchParams | null,
  allowedApps: AppKey[],
  isDemoWechat: boolean
): AppKey | undefined {
  const requestedApp = normalizeAppKey(appFromParams(sp));

  // URL wins ONLY if known AND allowed for this tenant
  if (isKnownApp(requestedApp) && allowedApps.includes(requestedApp)) {
    return requestedApp;
  }

  // Demo WeChat override ONLY if scheduler is allowed
  if (isDemoWechat && allowedApps.includes("scheduler")) {
    return "scheduler";
  }

  // Strict tenant fallback
  const firstAllowedKnownApp = allowedApps.find((app) => app in APP_MODE_SUPPORT);

  return firstAllowedKnownApp;
}