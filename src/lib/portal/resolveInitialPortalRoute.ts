/* ======================================================================
   src/lib/portal/resolveInitialPortalRoute.ts
   ====================================================================== */

import { APP_MODE_SUPPORT, type AppKey } from "@/components/portal/apps";
import type { Mode } from "@/components/portal/state/PortalSessionStore";
import { resolveEffectiveApp } from "@/lib/portal/resolveEffectiveApp";

export type UiVariant = "classic" | "workspace";

export type InitialPortalRoute = {
  effectiveApp: AppKey | undefined;
  effectiveMode: Mode;
  effectiveUi: UiVariant;
  shouldBypassWorkspaceGate: boolean;
};

function normalizeMode(raw: string | null): Mode | undefined {
  const value = (raw || "").trim().toLowerCase();

  if (value === "operational") return "operational";
  if (value === "conversation") return "conversation";
  if (value === "conversational") return "conversation";

  return undefined;
}

function modeFromParams(sp: URLSearchParams | null): Mode | undefined {
  if (!sp) return undefined;

  const mode = normalizeMode(sp.get("mode"));
  if (mode) return mode;

  const ui = (sp.get("ui") || "").trim().toLowerCase();
  if (ui === "workspace") return "operational";
  if (ui === "classic") return "conversation";

  return undefined;
}

function uiFromMode(mode: Mode): UiVariant {
  return mode === "operational" ? "workspace" : "classic";
}

export function resolveInitialPortalRoute(args: {
  sp: URLSearchParams | null;
  allowedApps: AppKey[];
  initialMode: Mode;
  isDemoHost: boolean;
  isDemoWechat: boolean;
}): InitialPortalRoute {
  const { sp, allowedApps, initialMode, isDemoHost, isDemoWechat } = args;

const requestedApp = (sp?.get("app") || "").trim();

let effectiveApp: AppKey | undefined =
  requestedApp in APP_MODE_SUPPORT
    ? (requestedApp as AppKey)
    : resolveEffectiveApp(sp, allowedApps, isDemoWechat);

  // ✅ SAFETY: ensure always valid (prevents crash)
  if (!effectiveApp && allowedApps.length > 0) {
    effectiveApp = allowedApps[0];
  }

  const explicitMode = modeFromParams(sp);

  const effectiveMode =
    explicitMode ??
    (isDemoHost ? "conversation" : initialMode);

  const effectiveUi = uiFromMode(effectiveMode);

  const shouldBypassWorkspaceGate = isDemoHost;

  return {
    effectiveApp,
    effectiveMode,
    effectiveUi,
    shouldBypassWorkspaceGate,
  };
}