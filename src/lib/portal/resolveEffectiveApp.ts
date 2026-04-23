/* ======================================================================
   src/lib/portal/resolveEffectiveApp.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-22
   - EXTRACT: central app resolution logic from PortalRoot
   - PURPOSE: single source of truth for URL → app selection
   - KEEP: logic identical to existing implementation (no behavior change)
   ====================================================================== */

import type { AppKey } from "@/components/portal/apps";

export function appFromParams(sp: URLSearchParams | null): AppKey | null {
  if (!sp) return null;

  const raw = (sp.get("app") || "").trim().toLowerCase();

  if (
    raw === "tracey" ||
    raw === "asset" ||
    raw === "hr" ||
    raw === "finance_flow" ||
    raw === "seo_flow" ||
    raw === "scheduler" ||
    raw === "claims" ||
    raw === "control_tower" ||
    raw === "room_control" ||
    raw === "workforce_insight"
  ) {
    return raw as AppKey;
  }

  return null;
}

export function resolveEffectiveApp(
  sp: URLSearchParams | null,
  allowedApps: AppKey[],
  isDemoWechat: boolean
): AppKey | undefined {
  const requested = appFromParams(sp);

  if (isDemoWechat && !requested) {
    return "scheduler" as AppKey;
  }

  if (allowedApps.length === 0) {
    return requested ?? undefined;
  }

  if (requested && allowedApps.includes(requested)) {
    return requested;
  }

  return allowedApps[0] ?? undefined;
}