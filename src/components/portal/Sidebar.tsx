"use client";

/* ======================================================================
   src/components/portal/Sidebar.tsx
   --------------------------------------------------------------
   CHANGELOG (local timestamp: 2026-03-05 06:xx +08:00)
   - ✅ UX: expanded sidebar shows tenant pill instead of gear
   - ✅ UX: collapsed sidebar keeps gear icon; tooltip includes tenant/env
   - ✅ Strict types: no any
   - ✅ Backward compatible: app list, actions, layout unchanged

   2026-03-05 (latest)
   - ✅ FIX: tenant pill label now reuses TenantBadge module helper
     (canonical resolveTenant(host, href) under the hood)
     - staging-demo.axtrace.ai => "demo • stg"
     - staging-app.axtrace.ai?tenant=infinix => "infinix • stg"

   2026-03-07
   - ✅ ADD: Logout button beside tenant pill in expanded sidebar footer
   - ✅ Red background logout button
   - ✅ Preserves next + dev_host for local simulation

   2026-03-09
   - ✅ ADD: tenant-based app visibility in sidebar
   - ✅ Sidebar now resolves tenant from URL / dev_host / host
   - ✅ Filters APPS by allowed app list from tenantApps config
   - ✅ Keeps existing UX/layout/logout/settings behavior unchanged

   2026-03-17
   - ✅ FIX: hide Logout button for demo portal only
   - ✅ KEEP: shared portal may still show Logout
   - ✅ Demo detection supports localhost + host + dev_host + tenant=demo
   - ✅ Local default http://localhost:3000/ is treated as demo
   - ✅ FIX: localhost with explicit real tenant/dev_host simulation is NOT treated as demo
   - ✅ FIX: localhost + staging/app tenant simulation now shows Logout correctly
   - ✅ FIX: hosted staging/shared/tenant domains logout on same hosted origin
   - ✅ FIX: localhost logout stays on localhost and preserves dev_host simulation
   - ✅ Backward compatible: logout flow itself unchanged

   2026-03-23
   - ✅ ADD: multilingual sidebar labels via useI18n()
   - ✅ KEEP: existing sidebar logic, filtering, logout, selection, and layout unchanged
   - ✅ UPDATE: translate visible shell labels only (Apps / New chat / Search / Logout / app labels)
   ====================================================================== */

import Image from "next/image";
import { useMemo } from "react";
import {
  Bot,
  PersonStanding,
  BadgeDollarSign,
  Sparkles,
  Search,
  PlusSquare,
  BriefcaseConveyorBelt,
  CalendarClock,
  LogOut,
  CreditCard,
  Radar,
  HousePlus,
  ContactRound,
} from "lucide-react";

import { APPS, type AppKey } from "./apps";
import { getAllowedAppsForTenant } from "./tenantApps";
import SettingsButton, {
  type SettingsButtonVariant,
} from "./settings/SettingsButton";
import { getTenantBadgeLabelFromBrowser } from "./TenantBadge";
import { useI18n } from "@/i18n/LanguageProvider";

type Props = {
  selectedKey: AppKey;
  onSelect: (nextKey: AppKey) => void;
  collapsed?: boolean;
  tenantLabel?: string;
};

function cx(...xs: Array<string | false | undefined | null>) {
  return xs.filter(Boolean).join(" ");
}

function iconFor(key: AppKey) {
  switch (key) {
    case "tracey":
      return Bot;
    case "asset":
      return BriefcaseConveyorBelt;
    case "hr":
      return PersonStanding;
    case "finance_flow":
      return BadgeDollarSign;
    case "seo_flow":
      return Sparkles;
    case "scheduler":
      return CalendarClock;
    case "claims":
      return CreditCard;
    case "control_tower":
      return Radar;
    case "room_control":
      return HousePlus;
    case "workforce_insight":
      return ContactRound;
    default:
      return Bot;
  }
}

function isLocalhostHost(host: string): boolean {
  const normalized = (host || "").trim().toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "0.0.0.0"
  );
}

function buildLogoutHref(): string {
  if (typeof window === "undefined") {
    return "/api/auth/logout?next=/";
  }

  const currentUrl = new URL(window.location.href);

  // Always call logout API on the CURRENT browser origin.
  // Hosted domains stay hosted; localhost stays localhost.
  const logoutUrl = new URL("/api/auth/logout", currentUrl.origin);

  const currentParams = new URLSearchParams(currentUrl.search);
  const devHost = (currentParams.get("dev_host") || "").trim();
  const tenant = (currentParams.get("tenant") || "").trim();

  if (devHost) {
    currentParams.set("dev_host", devHost);
  }

  if (tenant) {
    currentParams.set("tenant", tenant);
  }

  const next =
    currentParams.toString().length > 0
      ? `${currentUrl.pathname}?${currentParams.toString()}`
      : currentUrl.pathname || "/";

  logoutUrl.searchParams.set("next", next);

  if (devHost) {
    logoutUrl.searchParams.set("dev_host", devHost);
  }

  if (tenant) {
    logoutUrl.searchParams.set("tenant", tenant);
  }

  return `${logoutUrl.pathname}${logoutUrl.search}`;
}

function doLogout(): void {
  window.location.href = buildLogoutHref();
}

function getTenantFromBrowser(): string {
  if (typeof window === "undefined") return "";

  const currentUrl = new URL(window.location.href);

  const qpTenant = (currentUrl.searchParams.get("tenant") || "")
    .trim()
    .toLowerCase();
  if (qpTenant) return qpTenant;

  const devHost = (currentUrl.searchParams.get("dev_host") || "")
    .trim()
    .toLowerCase();

  if (devHost) {
    if (devHost === "staging-demo.axtrace.ai") return "demo";
    if (devHost === "demo.axtrace.ai") return "demo";

    if (devHost === "staging-app.axtrace.ai" || devHost === "app.axtrace.ai") {
      return "";
    }

    if (devHost.startsWith("staging-") && devHost.endsWith(".axtrace.ai")) {
      const firstLabel = devHost.split(".")[0] || "";
      return firstLabel.replace("staging-", "").trim();
    }

    if (devHost.endsWith(".axtrace.ai")) {
      const firstLabel = devHost.split(".")[0] || "";
      return firstLabel.trim();
    }
  }

  const host = currentUrl.hostname.toLowerCase();

  if (isLocalhostHost(host)) {
    return "demo";
  }

  if (host === "staging-demo.axtrace.ai" || host === "demo.axtrace.ai") {
    return "demo";
  }

  if (host === "staging-app.axtrace.ai" || host === "app.axtrace.ai") {
    return "";
  }

  if (host.startsWith("staging-") && host.endsWith(".axtrace.ai")) {
    const firstLabel = host.split(".")[0] || "";
    return firstLabel.replace("staging-", "").trim();
  }

  if (host.endsWith(".axtrace.ai")) {
    const firstLabel = host.split(".")[0] || "";
    return firstLabel.trim();
  }

  return "";
}

function isDemoPortalFromBrowser(): boolean {
  if (typeof window === "undefined") return false;

  const currentUrl = new URL(window.location.href);

  const qpTenant = (currentUrl.searchParams.get("tenant") || "")
    .trim()
    .toLowerCase();

  const devHost = (currentUrl.searchParams.get("dev_host") || "")
    .trim()
    .toLowerCase();

  const host = currentUrl.hostname.toLowerCase();

  if (host.includes("demo.axtrace.ai")) return true;
  if (devHost.includes("demo.axtrace.ai")) return true;
  if (qpTenant === "demo") return true;

  if (isLocalhostHost(host)) {
    const hasExplicitRealTenant = qpTenant !== "" && qpTenant !== "demo";
    const hasExplicitRealDevHost =
      devHost !== "" && !devHost.includes("demo.axtrace.ai");

    if (hasExplicitRealTenant || hasExplicitRealDevHost) {
      return false;
    }

    return true;
  }

  return false;
}

function getAppLabel(key: AppKey, t: (key: string) => string): string {
  switch (key) {
    case "tracey":
      return t("platform.traceyAgent");
    case "asset":
      return t("platform.assetAgent");
    case "hr":
      return t("platform.hrAgent");
    case "finance_flow":
      return t("platform.financeAgent");
    case "seo_flow":
      return t("platform.aiSeoAgent");
    case "scheduler":
      return t("platform.schedulerAgent");
    case "claims":
      return t("platform.claimsAgent");
    case "control_tower":
      return t("platform.controlTowerAgent");
    case "room_control":
      return t("platform.roomControlAgent");
    case "workforce_insight":
      return t("platform.workforceInsightAgent");
    default:
      return key;
  }
}

export default function Sidebar({
  selectedKey,
  onSelect,
  collapsed,
  tenantLabel,
}: Props) {
  const { t } = useI18n();

  const isCollapsed = Boolean(collapsed);
  const settingsVariant: SettingsButtonVariant = isCollapsed ? "icon" : "pill";

  const effectiveTenantLabel = useMemo(() => {
    const passed = (tenantLabel || "").trim();
    if (passed) return passed;
    return getTenantBadgeLabelFromBrowser();
  }, [tenantLabel]);

  const tenant = useMemo(() => getTenantFromBrowser(), []);
  const showLogout = useMemo(() => !isDemoPortalFromBrowser(), []);

  const apps = useMemo(() => {
    const allowedApps = getAllowedAppsForTenant(tenant);

    if (!tenant || allowedApps.length === 0) {
      return APPS;
    }

    return APPS.filter((app) => allowedApps.includes(app.key));
  }, [tenant]);

  return (
    <aside className="h-full w-full flex flex-col bg-[var(--ax-panel)] text-[color:var(--ax-text)]">
      <div
        className={cx(
          "shrink-0 border-b",
          isCollapsed ? "px-2 py-3" : "px-4 py-3"
        )}
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        <div
          className={cx(
            "flex items-center gap-2",
            isCollapsed && "justify-center"
          )}
        >
          <div className="relative h-8 w-8 shrink-0">
            <Image
              src="/axtrace-logo-white.svg"
              alt="AxTrace"
              fill
              className="object-contain ax-logo-light"
              priority
            />
            <Image
              src="/axtrace-logo-black.svg"
              alt="AxTrace"
              fill
              className="object-contain ax-logo-dark"
              priority
            />
          </div>

          {!isCollapsed && (
            <div className="min-w-0">
              <div className="text-sm font-semibold leading-tight truncate">
                AxTrace
              </div>
              <div className="text-[11px] ax-muted truncate">
                {t("platform.apps")}
              </div>
            </div>
          )}
        </div>
      </div>

      {isCollapsed ? (
        <div className="shrink-0 px-2 pt-2 space-y-1">
          <button
            type="button"
            className="w-full h-10 rounded-xl flex items-center justify-center transition-colors hover:bg-[var(--ax-hover)] focus:outline-none"
            aria-label={t("platform.newChat")}
            title={t("platform.newChat")}
            style={{ WebkitTapHighlightColor: "transparent" }}
          >
            <PlusSquare size={18} className="text-current opacity-80" />
          </button>

          <button
            type="button"
            className="w-full h-10 rounded-xl flex items-center justify-center transition-colors hover:bg-[var(--ax-hover)] focus:outline-none"
            aria-label={t("common.search")}
            title={t("common.search")}
            style={{ WebkitTapHighlightColor: "transparent" }}
          >
            <Search size={18} className="text-current opacity-80" />
          </button>
        </div>
      ) : null}

      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className={cx("py-2", isCollapsed ? "px-2" : "px-3")}>
          {apps.map((app) => {
            const Icon = iconFor(app.key);
            const active = app.key === selectedKey;
            const appLabel = getAppLabel(app.key, t);

            return (
              <button
                key={app.key}
                type="button"
                onClick={() => onSelect(app.key)}
                className={cx(
                  "relative w-full rounded-xl transition-colors",
                  isCollapsed
                    ? "h-10 flex items-center justify-center"
                    : "px-3 py-2 flex items-center gap-3",
                  "hover:bg-[var(--ax-hover)]",
                  "focus:outline-none"
                )}
                style={{ WebkitTapHighlightColor: "transparent" }}
                title={isCollapsed ? appLabel : undefined}
                aria-current={active ? "page" : undefined}
              >
                {active && (
                  <span
                    className="absolute inset-0 rounded-xl pointer-events-none"
                    style={{
                      background: "var(--ax-active, rgba(255,255,255,.16))",
                      boxShadow:
                        "inset 0 0 0 1px var(--ax-border-active, rgba(255,255,255,.22)), 0 10px 28px rgba(0,0,0,.22)",
                    }}
                  />
                )}

                {active && !isCollapsed && (
                  <span
                    className="absolute left-1 top-1 bottom-1 w-[3px] rounded-full pointer-events-none"
                    style={{ background: "var(--ax-accent, #3b82f6)" }}
                  />
                )}

                <span className="relative z-10 flex items-center gap-3">
                  <Icon
                    size={18}
                    className={cx(
                      "text-current",
                      active ? "opacity-100" : "opacity-80"
                    )}
                  />

                  {!isCollapsed && (
                    <span className="min-w-0 text-left">
                      <span className="text-sm font-medium truncate block">
                        {appLabel}
                      </span>
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={cx(
          "shrink-0 border-t",
          isCollapsed ? "p-2" : "p-3"
        )}
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        <div
          className={cx(
            "flex items-center",
            isCollapsed ? "justify-center" : "justify-between gap-2"
          )}
        >
          <SettingsButton
            collapsed={isCollapsed}
            variant={settingsVariant}
            tenantLabel={effectiveTenantLabel}
          />

          {!isCollapsed && showLogout && (
            <button
              type="button"
              onClick={doLogout}
              className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-xs font-medium text-white shadow-sm transition-colors hover:opacity-90"
              style={{ backgroundColor: "#dc2626" }}
              aria-label={t("platform.logout")}
              title={t("platform.logout")}
            >
              <LogOut size={14} />
              <span>{t("platform.logout")}</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}