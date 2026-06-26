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
import { useEffect, useMemo, useState } from "react";
import {
  Bot,
  PersonStanding,
  BadgeDollarSign,
  Sparkles,
  Search,
  PlusSquare,
  BriefcaseConveyorBelt,
  MessagesSquare,
  CalendarClock,
  LogOut,
  CreditCard,
  Radar,
  HousePlus,
  ContactRound,
  Star,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  TrendingUp,
  LifeBuoy,
  // HandCoins
} from "lucide-react";
import type { AppKey } from "./apps";
import { getTenantBrandingFromBrowser } from "./tenantBranding";

import SettingsButton, {
  type SettingsButtonVariant,
} from "./settings/SettingsButton";
import { getTenantBadgeLabelFromBrowser } from "./TenantBadge";
import { useI18n } from "@/i18n/LanguageProvider";
import { buildSidebar } from "./sidebarBuilder";
import type { AgentDefinition } from "./agentRegistry";
import { TENANT_POLICY, TENANT_PINNED } from "./tenantPolicy";
import { tenantSupportsCognito } from "@/lib/auth/tenantAuthProviders";
import type { SidebarRbacMode } from "./sidebarRbac";

type KnownTenant = keyof typeof TENANT_POLICY;
type Props = {
  selectedKey: AppKey;
  onSelect: (nextKey: AppKey) => void;
  collapsed?: boolean;
  tenantLabel?: string;
  currentUserRole?: string | null;
  sidebarRbacMode?: SidebarRbacMode;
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
    // case "payroll":
    //   return HandCoins;
    case "seo_flow":
      return Sparkles;
    case "scheduler":
      return CalendarClock;
    case "opsIntake":
      return MessagesSquare;
    case "sales_traction":
      return TrendingUp;
    case "support_hub":
      return LifeBuoy;
    case "claims":
      return CreditCard;
    case "control_tower":
      return Radar;
    case "replay":
      return RotateCcw;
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
    return "/login";
  }

  const currentUrl = new URL(window.location.href);

  const tenant = (currentUrl.searchParams.get("tenant") || "").trim();

  const devHost = (currentUrl.searchParams.get("dev_host") || "").trim();

  const locale = (currentUrl.searchParams.get("locale") || "").trim() || "en";

  const isCognitoTenant = tenantSupportsCognito(tenant);

  const logoutUrl = new URL(
    isCognitoTenant ? "/api/auth/cognito/logout" : "/api/auth/logout",
    currentUrl.origin,
  );

  logoutUrl.searchParams.set("tenant", tenant);
  logoutUrl.searchParams.set("locale", locale);

  if (devHost) {
    logoutUrl.searchParams.set("dev_host", devHost);
  }

  const next =
    currentUrl.search.length > 0
      ? `${currentUrl.pathname}${currentUrl.search}`
      : currentUrl.pathname || "/";

  logoutUrl.searchParams.set("next", next);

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
    // case "payroll":
    //   return t("platform.payrollAgent");
    case "seo_flow":
      return t("platform.aiSeoAgent");
    case "scheduler":
      return t("platform.schedulerAgent");
    case "opsIntake":
      return t("platform.opsIntakeAgent");
    case "sales_traction":
      return t("platform.salesTraction");
    case "support_hub":
      return t("platform.supportHubAgent");
    case "claims":
      return t("platform.claimsAgent");
    case "control_tower":
      return t("platform.controlTowerAgent");
    case "replay":
      return t("platform.replayAgent");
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
  currentUserRole,
  sidebarRbacMode = "off",
}: Props) {
  const { t } = useI18n();
  const branding = getTenantBrandingFromBrowser();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    pinned: true,
    home: true,
    monitor: true,
    investigate: true,
    operate: true,
    knowledge: true,
  });

  function expandAll() {
    setOpenGroups({
      pinned: true,
      home: true,
      monitor: true,
      investigate: true,
      operate: true,
      knowledge: true,
    });
  }

  function collapseAll() {
    setOpenGroups({
      pinned: true,
      home: false,
      monitor: false,
      investigate: false,
      operate: false,
      knowledge: false,
    });
  }

  const allNonPinnedClosed =
    !openGroups.home &&
    !openGroups.monitor &&
    !openGroups.investigate &&
    !openGroups.operate &&
    !openGroups.knowledge;

  function renderGroup(
    groupKey: string,
    title: string,
    items: AgentDefinition[],
  ) {
    if (!items || items.length === 0) return null;

    const isOpen = openGroups[groupKey];

    return (
      <div
        className={cx(
          "mb-2",
          groupKey === "pinned" && "bg-[rgba(37,99,235,0.04)] rounded-xl py-1",
        )}
      >
        {/* HEADER */}
        {!isCollapsed && (
          <div className="flex items-center justify-between px-3 py-2 mt-2 mb-1">
            <button
              type="button"
              onClick={() => {
                if (groupKey === "pinned") return;

                setOpenGroups((prev) => ({
                  ...prev,
                  [groupKey]: !prev[groupKey],
                }));
              }}
              className={cx(
                "flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em]",
                "text-neutral-500 hover:text-neutral-900",
                groupKey === "pinned" &&
                "cursor-default hover:text-neutral-500",
              )}
            >
              <span>{title}</span>

              {groupKey !== "pinned" && (
                <span
                  className={cx(
                    "text-[10px] transition-transform",
                    isOpen ? "rotate-90" : "",
                  )}
                >
                  ▶
                </span>
              )}
            </button>

            {/* ✅ ONLY FOR PINNED */}
            {groupKey === "pinned" && !isCollapsed && (
              <button
                type="button"
                onClick={resetPinned}
                className="text-[10px] text-blue-500 hover:underline"
              >
                {t("platform.actions.reset")}
              </button>
            )}
          </div>
        )}

        {/* ITEMS */}
        <div
          className={cx(
            "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
            isOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            {items.map((app) => {
              const Icon = iconFor(app.key);
              const active = groupKey !== "pinned" && app.key === selectedKey;
              const appLabel = getAppLabel(app.key, t);
              const isPinned = pinnedKeys.includes(app.key);
              const isDefaultPinned = (
                safeTenant ? (TENANT_PINNED[safeTenant] ?? []) : []
              ).includes(app.key);
              return (
                <div key={app.key} className="group flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSelect(app.key)}
                    className={cx(
                      "relative flex-1 rounded-xl transition-all duration-150",
                      isCollapsed
                        ? "h-10 flex items-center justify-center"
                        : "px-3 py-2.5 flex items-center gap-3",
                      "hover:bg-[var(--ax-hover)] hover:translate-x-[1px]",
                      "focus:outline-none",
                    )}
                  >
                    {active && (
                      <span
                        className="absolute inset-0 rounded-xl"
                        style={{
                          background:
                            "linear-gradient(90deg, rgba(37,99,235,.18), rgba(37,99,235,.08))",
                          boxShadow:
                            "inset 3px 0 0 var(--ax-accent, #2563eb), 0 2px 6px rgba(37,99,235,0.12)",
                        }}
                      />
                    )}

                    <span className="relative z-10 flex items-center gap-3">
                      <Icon size={18} />
                      {!isCollapsed && (
                        <span className="text-sm font-medium">{appLabel}</span>
                      )}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <button
                      type="button"
                      onClick={() => togglePinned(app.key)}
                      className={cx(
                        "h-8 w-8 rounded-lg flex items-center justify-center",
                        "opacity-0 group-hover:opacity-100 transition-all duration-150 scale-90 group-hover:scale-100",
                        pinnedKeys.includes(app.key) && "opacity-100",
                        "hover:bg-[var(--ax-hover)]",
                      )}
                      title={
                        isPinned
                          ? t("platform.actions.unpin")
                          : t("platform.actions.pin")
                      }
                      aria-label={
                        isPinned
                          ? t("platform.actions.unpin")
                          : t("platform.actions.pin")
                      }
                    >
                      <Star
                        size={15}
                        className={cx(
                          groupKey === "pinned"
                            ? isDefaultPinned
                              ? "fill-current text-blue-500"
                              : "fill-current text-yellow-400"
                            : isPinned
                              ? "opacity-0 group-hover:opacity-40"
                              : "opacity-45",
                        )}
                      />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
  const isCollapsed = Boolean(collapsed);
  const settingsVariant: SettingsButtonVariant = isCollapsed ? "icon" : "pill";

  const effectiveTenantLabel = useMemo(() => {
    const passed = (tenantLabel || "").trim();
    if (passed) return passed;
    return getTenantBadgeLabelFromBrowser();
  }, [tenantLabel]);

  const tenant = useMemo(() => getTenantFromBrowser(), []);
  const showLogout = useMemo(() => !isDemoPortalFromBrowser(), []);

  const safeTenant: KnownTenant | null =
    tenant && Object.prototype.hasOwnProperty.call(TENANT_POLICY, tenant)
      ? (tenant as KnownTenant)
      : null;

  const defaultPinnedKeys: AppKey[] = safeTenant
    ? (TENANT_PINNED[safeTenant] ?? [])
    : [];

  const pinnedStorageKey = `axtrace:sidebar:pinned:${safeTenant}`;

  const [pinnedKeys, setPinnedKeys] = useState<AppKey[]>(() => {
    if (typeof window === "undefined") return defaultPinnedKeys;

    try {
      const raw = window.localStorage.getItem(pinnedStorageKey);
      if (!raw) return defaultPinnedKeys;

      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return defaultPinnedKeys;

      const allowedSet = new Set<AppKey>(
        safeTenant ? TENANT_POLICY[safeTenant] : [],
      );

      const cleaned = parsed.filter((key): key is AppKey => {
        return typeof key === "string" && allowedSet.has(key as AppKey);
      });

      return cleaned.length > 0 ? cleaned : defaultPinnedKeys;
    } catch {
      return defaultPinnedKeys;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(pinnedStorageKey, JSON.stringify(pinnedKeys));
    } catch { }
  }, [pinnedStorageKey, pinnedKeys]);

  function resetPinned() {
    setPinnedKeys(safeTenant ? (TENANT_PINNED[safeTenant] ?? []) : []);
  }

  function togglePinned(appKey: AppKey) {
    setPinnedKeys((prev) => {
      if (prev.includes(appKey)) {
        return prev.filter((key) => key !== appKey);
      }

      return [appKey, ...prev];
    });
  }

  const { pinned, groups } = buildSidebar(safeTenant, pinnedKeys, {
    mode: sidebarRbacMode,
    role: currentUserRole,
  });

  return (
    <aside className="h-full w-full flex flex-col bg-[var(--ax-panel)] text-[color:var(--ax-text)]">
      <div
        className={cx(
          "shrink-0 border-b",
          isCollapsed ? "px-2 py-3" : "px-4 py-3",
        )}
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        <div
          className={cx(
            "flex items-center gap-2",
            isCollapsed && "justify-center",
          )}
        >
          <div className="flex items-center justify-center h-10">
            {isCollapsed ? (
              <>
                <Image
                  src={branding.icon}
                  alt={branding.name}
                  width={branding.iconSize}
                  height={branding.iconSize}
                  className="object-contain ax-logo-light"
                  priority
                />

                <Image
                  src={branding.icon}
                  alt={branding.name}
                  width={branding.iconSize}
                  height={branding.iconSize}
                  className="object-contain ax-logo-dark"
                  priority
                />
              </>
            ) : (
              <>
                <Image
                  src={branding.logo}
                  alt={branding.name}
                  width={branding.logoWidth}
                  height={branding.logoHeight}
                  className="object-contain ax-logo-light"
                  priority
                />

                <Image
                  src={branding.logoDark ?? branding.logo}
                  alt={branding.name}
                  width={branding.logoWidth}
                  height={branding.logoHeight}
                  className="object-contain ax-logo-dark"
                  priority
                />
              </>
            )}
          </div>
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
          {!isCollapsed && (
            <div className="flex items-center justify-end px-1 mb-2">
              <button
                type="button"
                onClick={() => {
                  if (allNonPinnedClosed) {
                    expandAll();
                  } else {
                    collapseAll();
                  }
                }}
                className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-md text-neutral-500 hover:text-neutral-900 hover:bg-[var(--ax-hover)] transition active:scale-95"
              >
                {allNonPinnedClosed ? (
                  <ChevronDown size={12} />
                ) : (
                  <ChevronUp size={12} />
                )}

                <span>
                  {allNonPinnedClosed
                    ? t("platform.actions.expandAll")
                    : t("platform.actions.collapseAll")}
                </span>
              </button>
            </div>
          )}
          {renderGroup("pinned", `★ ${t("platform.group.pinned")}`, pinned)}

          {renderGroup("home", t("platform.group.home"), groups.home)}
          {renderGroup("monitor", t("platform.group.monitor"), groups.monitor)}
          {renderGroup(
            "investigate",
            t("platform.group.investigate"),
            groups.investigate,
          )}
          {renderGroup("operate", t("platform.group.operate"), groups.operate)}
          {renderGroup(
            "knowledge",
            t("platform.group.knowledge"),
            groups.knowledge,
          )}
        </div>
      </div>

      <div
        className={cx("shrink-0 border-t", isCollapsed ? "p-2" : "p-3")}
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        <div
          className={cx(
            "flex",
            isCollapsed
              ? "flex-col items-center gap-2"
              : "items-center justify-between gap-2",
          )}
        >
          <SettingsButton
            collapsed={isCollapsed}
            variant={settingsVariant}
            tenantLabel={effectiveTenantLabel}
          />

          {showLogout && (
            <button
              type="button"
              onClick={doLogout}
              className={cx(
                "inline-flex h-9 items-center text-xs font-medium shadow-sm transition-colors hover:opacity-90",
                isCollapsed
                  ? "w-9 justify-center rounded-xl text-white"
                  : "gap-2 rounded-full px-3 text-white",
              )}
              style={{ backgroundColor: "#dc2626" }}
              aria-label={t("platform.logout")}
              title={t("platform.logout")}
            >
              <LogOut size={14} />
              {!isCollapsed ? <span>{t("platform.logout")}</span> : null}
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
