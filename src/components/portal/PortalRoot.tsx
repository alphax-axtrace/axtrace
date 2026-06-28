"use client";

/* ======================================================================
   src/components/portal/PortalRoot.tsx
   --------------------------------------------------------------
   CHANGELOG

   2026-03-09 +08:00
   - ✅ ADD: tenant-based app guard using tenantApps config
   - ✅ ADD: parse current tenant and allowed apps before PortalSessionProvider init
   - ✅ ADD: redirect invalid / disallowed app query to first allowed app
   - ✅ ADD: keep unrestricted tenants backward-compatible
   - ✅ ADD: preserve existing mode / login / workspace access behavior

   2026-03-28
   - ✅ ADD: detect WeChat + demo context in PortalRoot
   - ✅ ADD: default scheduler app only for demo + WeChat when no app param is present
   - ✅ ADD: apply preferred language using existing LanguageProvider setLang()
   - ✅ KEEP: no change to non-demo or non-WeChat behavior

   2026-03-28
   - ✅ FIX: avoid hydration mismatch when enabling WeChat mini shell
   - ✅ CHANGE: resolve mini mode only after client mount
   - ✅ KEEP: demo + WeChat scheduler default logic unchanged
   Notes:
   - If tenant has explicit app restriction (e.g. infinix -> scheduler only),
     direct URL access such as ?tenant=infinix&app=claims will be corrected
     to ?tenant=infinix&app=scheduler
   - If tenant has no explicit restriction (e.g. alphaxtec, demo),
     existing "all apps visible" behavior is preserved
   ====================================================================== */
"use client";
import React, {
  useMemo,
  useEffect,
  useSyncExternalStore,
  useState,
} from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import ClassicRoot from "./classic/ClassicRoot";
import WorkspaceRoot from "./workspace/WorkspaceRoot";

import {
  PortalSessionProvider,
  usePortalSession,
  type Mode,
} from "@/components/portal/state/PortalSessionStore";
import { APP_MODE_SUPPORT, type AppKey } from "@/components/portal/apps";
import { TENANT_PINNED, TENANT_POLICY } from "@/components/portal/tenantPolicy";
import { isWeChatBrowser } from "@/lib/device/isWeChat";
import { isDemoContext } from "@/lib/host/isDemoContext";
import { detectPreferredLanguage } from "@/i18n/detectPreferredLanguage";
import { useI18n } from "@/i18n/LanguageProvider";
import { SchedulerMiniShell } from "@/components/scheduler/ui/SchedulerMiniShell";
import { SchedulerMiniToolsSheet } from "@/components/scheduler/ui/SchedulerMiniToolsSheet";

import { resolveInitialPortalRoute } from "@/lib/portal/resolveInitialPortalRoute";
import { isEnabledLanguage } from "@/i18n/languages";
export type UiVariant = "classic" | "workspace";
export type InitialMode = "operational" | "conversation";

type PortalSearchParams = Record<string, string | string[] | undefined>;

type Props = {
  initialMode: InitialMode;
  searchParams?: PortalSearchParams;
  currentTenantId?: string | null;
  currentUserRole?: string | null;
};

type WindowWithAx = Window & {
  __ax_setMode?: (m: Mode) => void;
  __ax_tenantLabel?: string;
};

type WorkspaceAccessResponse = {
  ok?: boolean;
  authorization?: {
    ok?: boolean;
    reason?: string;
    resolvedTenantId?: string | null;
    role?: string | null;
  };
  context?: {
    host?: string;
    env?: string;
    hostTenantId?: string | null;
    resolvedTenantId?: string | null;
    sharedPortal?: boolean;
    requireLogin?: boolean;
    authProvider?: string;
  };
};

const URL_MODE_KEY = "mode";
const URL_UI_KEY = "ui";

const URL_MODE_OPERATIONAL = "operational";
const URL_MODE_CONVERSATION = "conversation";

/**
 * 改这里即可：
 * - 如果你的登录页是 /login，就保持不变
 * - 如果你的登录入口其实是首页，就改成 "/"
 */
const LOGIN_PATH = "/login";
function subscribeClientReady(): () => void {
  return () => {};
}

function getClientReadySnapshot(): boolean {
  return true;
}

function getClientReadyServerSnapshot(): boolean {
  return false;
}
function buildLoginHref(): string {
  if (typeof window === "undefined") {
    return `${LOGIN_PATH}?next=${encodeURIComponent("/")}`;
  }

  const currentUrl = new URL(window.location.href);
  const next = `${currentUrl.pathname}${currentUrl.search}`;

  const loginUrl = new URL(LOGIN_PATH, window.location.origin);
  loginUrl.searchParams.set("next", next);

  const devHost = (currentUrl.searchParams.get("dev_host") || "").trim();
  const tenant = (currentUrl.searchParams.get("tenant") || "").trim();
  const locale = (currentUrl.searchParams.get("locale") || "").trim();

  if (devHost) {
    loginUrl.searchParams.set("dev_host", devHost);
  }

  if (tenant) {
    loginUrl.searchParams.set("tenant", tenant);
  }

  if (locale) {
    loginUrl.searchParams.set("locale", locale);
  }

  return `${loginUrl.pathname}${loginUrl.search}`;
}

function buildDebugContextUrl(): string {
  if (typeof window === "undefined") {
    return "/api/debug/context";
  }

  const currentUrl = new URL(window.location.href);
  const apiUrl = new URL("/api/debug/context", window.location.origin);

  const devHost = (currentUrl.searchParams.get("dev_host") || "").trim();
  const tenant = (currentUrl.searchParams.get("tenant") || "").trim();

  if (devHost) {
    apiUrl.searchParams.set("dev_host", devHost);
  }

  if (tenant) {
    apiUrl.searchParams.set("tenant", tenant);
  }

  return `${apiUrl.pathname}${apiUrl.search}`;
}

function modeToUrlValue(m: Mode): string {
  return m === "operational" ? URL_MODE_OPERATIONAL : URL_MODE_CONVERSATION;
}

function variantFromMode(mode: Mode): UiVariant {
  return mode === "operational" ? "workspace" : "classic";
}

function buildUrl(pathname: string, params: URLSearchParams): string {
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

type TenantEnv = "prod" | "staging" | "local";

type TenantInfo = {
  tenant: string | null;
  env: TenantEnv;
};

function normalizeHost(host: string): string {
  const h = host.toLowerCase().trim();
  return h.includes(":") ? h.split(":")[0] : h;
}

function isEntryPortalHost(host: string): boolean {
  return (
    host === "app.axtrace.ai" ||
    host === "demo.axtrace.ai" ||
    host === "staging-app.axtrace.ai" ||
    host === "staging-demo.axtrace.ai"
  );
}

function envShort(env: TenantEnv): "prod" | "stg" | "local" {
  if (env === "staging") return "stg";
  if (env === "local") return "local";
  return "prod";
}

function parseTenantInfo(): TenantInfo {
  const host = normalizeHost(window.location.host);
  const url = new URL(window.location.href);

  const qpTenant = (url.searchParams.get("tenant") || "").trim().toLowerCase();

  const devHost = (url.searchParams.get("dev_host") || "").trim().toLowerCase();

  const effectiveHost = normalizeHost(devHost || host);

  if (
    effectiveHost === "demo.axtrace.ai" ||
    effectiveHost === "staging-demo.axtrace.ai"
  ) {
    return {
      tenant: qpTenant || "demo",
      env: effectiveHost.startsWith("staging-") ? "staging" : "prod",
    };
  }

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".localhost")
  ) {
    if (devHost) {
      if (
        effectiveHost.startsWith("staging-") &&
        effectiveHost.endsWith(".axtrace.ai")
      ) {
        const first = effectiveHost.split(".")[0] || "";
        const tenant = first.replace("staging-", "") || null;
        return { tenant: qpTenant || tenant, env: "local" };
      }

      if (effectiveHost.endsWith(".axtrace.ai")) {
        const tenant = effectiveHost.split(".")[0] || null;
        return { tenant: qpTenant || tenant, env: "local" };
      }
    }

    return { tenant: qpTenant || "demo", env: "local" };
  }

  if (isEntryPortalHost(effectiveHost)) {
    const env: TenantEnv = effectiveHost.startsWith("staging-")
      ? "staging"
      : "prod";

    return { tenant: qpTenant || null, env };
  }

  if (
    effectiveHost.startsWith("staging-") &&
    effectiveHost.endsWith(".axtrace.ai")
  ) {
    const first = effectiveHost.split(".")[0] || "";
    const tenant = first.replace("staging-", "") || null;

    return { tenant, env: "staging" };
  }

  if (effectiveHost.endsWith(".axtrace.ai")) {
    const tenant = effectiveHost.split(".")[0] || null;
    return { tenant, env: "prod" };
  }

  return { tenant: qpTenant || null, env: "prod" };
}

function getAllowedAppsForTenant(tenant?: string | null): AppKey[] {
  const key = (tenant || "").trim().toLowerCase();

  if (!key || key === "multi") {
    return [];
  }

  if (key === "demo") {
    return Object.keys(APP_MODE_SUPPORT) as AppKey[];
  }

  return TENANT_POLICY[key] ?? [];
}

function getDefaultAppForTenant(tenant?: string | null): AppKey | undefined {
  const key = tenant?.trim().toLowerCase();

  if (!key || key === "multi") {
    return undefined;
  }

  if (key === "demo") {
    return "control_tower";
  }

  const allowedApps = TENANT_POLICY[key] ?? [];
  const pinnedApps = TENANT_PINNED[key] ?? [];

  return pinnedApps.find((app) => allowedApps.includes(app)) ?? allowedApps[0];
}

function tenantLabelFromInfo(info: TenantInfo): string {
  return info.tenant
    ? `${info.tenant} · ${envShort(info.env)}`
    : `AxTrace · ${envShort(info.env)}`;
}

function formatAccessReason(reason?: string): string {
  switch ((reason || "").trim()) {
    case "login_required":
      return "Login required.";
    case "user_not_provisioned":
      return "Your account is not provisioned for this workspace.";
    case "user_inactive":
      return "Your account is inactive.";
    case "tenant_mismatch":
      return "Your account does not belong to this tenant.";
    case "access_check_failed":
      return "Unable to verify workspace access right now.";
    default:
      return "You do not have access to this workspace.";
  }
}

function WorkspaceAccessGate({
  children,
  bypass = false,
}: {
  children: React.ReactNode;
  bypass?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [reason, setReason] = useState<string>("");
  const [hostInfo, setHostInfo] = useState<string>("");

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (bypass) {
        setAllowed(true);
        setReason("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const resp = await fetch(buildDebugContextUrl(), {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const json = (await resp.json()) as WorkspaceAccessResponse;

        if (cancelled) return;

        const authOk = json.authorization?.ok === true;
        const host = json.context?.host || "";
        const tenant =
          json.context?.resolvedTenantId || json.context?.hostTenantId || "";
        const hostLabel = [host, tenant].filter(Boolean).join(" · ");

        setHostInfo(hostLabel);

        if (resp.ok && authOk) {
          setAllowed(true);
          setReason("");
        } else {
          setAllowed(false);
          setReason(json.authorization?.reason || "access_denied");
        }
      } catch {
        if (cancelled) return;
        setAllowed(false);
        setReason("access_check_failed");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [bypass]);

  useEffect(() => {
    if (bypass) return;
    if (loading) return;
    if (allowed) return;

    if (reason === "login_required") {
      router.replace(buildLoginHref());
    }
  }, [allowed, loading, reason, router, bypass]);

  // 🔑 unify render logic
  if (bypass) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="rounded-xl border border-neutral-200 bg-white px-6 py-5 text-sm text-neutral-600 shadow-sm">
          Checking workspace access...
        </div>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <div className="text-lg font-semibold text-neutral-900">
            Access denied
          </div>
          <div className="mt-2 text-sm text-neutral-600">
            {formatAccessReason(reason)}
          </div>

          {hostInfo ? (
            <div className="mt-4 rounded-lg bg-neutral-50 px-3 py-2 text-xs text-neutral-500">
              {hostInfo}
            </div>
          ) : null}

          <div className="mt-5 text-xs text-neutral-500">
            Please sign in with a provisioned account for this tenant.
          </div>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => router.replace(buildLoginHref())}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Return to login
            </button>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function InnerPortalRoot({
  initialMode,
  currentTenantId = null,
  currentUserRole = null,
  isMiniMode = false,
  isDemoWechat = false,
}: Props & { isMiniMode?: boolean; isDemoWechat?: boolean }) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { setMode, hydrateChatFromLastExecution } = usePortalSession();

  const tenantInfo = useMemo(() => {
    if (typeof window === "undefined") {
      return { tenant: null, env: "prod" as const };
    }

    try {
      return parseTenantInfo();
    } catch {
      return { tenant: null, env: "prod" as const };
    }
  }, []);

  const tenantLabel = useMemo(() => {
    return tenantLabelFromInfo(tenantInfo);
  }, [tenantInfo]);

  const allowedApps = useMemo(() => {
    return getAllowedAppsForTenant(tenantInfo.tenant);
  }, [tenantInfo]);

  const routeState = useMemo(() => {
    return resolveInitialPortalRoute({
      sp,
      allowedApps,
      initialMode,
      isDemoHost: tenantInfo.tenant === "demo" || isDemoContext(),
      isDemoWechat,
    });
  }, [sp, allowedApps, initialMode, isDemoWechat, tenantInfo.tenant]);

  const tenantDefaultApp = getDefaultAppForTenant(tenantInfo.tenant);

  const effectiveApp = useMemo(() => {
    return routeState.effectiveApp &&
      allowedApps.includes(routeState.effectiveApp)
      ? routeState.effectiveApp
      : tenantDefaultApp;
  }, [routeState.effectiveApp, allowedApps, tenantDefaultApp]);

  const requestedMode = (sp?.get("mode") || routeState.effectiveMode) as Mode;

  const supportedModes = effectiveApp ? APP_MODE_SUPPORT[effectiveApp] : [];

  const resolvedMode: Mode = supportedModes.includes(requestedMode)
    ? requestedMode
    : (supportedModes[0] ?? initialMode);

  const variant = useMemo(() => variantFromMode(resolvedMode), [resolvedMode]);

  useEffect(() => {
    setMode(resolvedMode);

    if (resolvedMode === "conversation") {
      hydrateChatFromLastExecution();
    }
  }, [resolvedMode, setMode, hydrateChatFromLastExecution]);

  useEffect(() => {
    const w = window as WindowWithAx;
    w.__ax_tenantLabel = tenantLabel;

    return () => {
      delete w.__ax_tenantLabel;
    };
  }, [tenantLabel]);

  useEffect(() => {
    if (allowedApps.length === 0) return;

    const currentApp = (sp?.get("app") || "").trim() as AppKey | "";
    const nextApp = effectiveApp;

    if (!nextApp) return;

    const currentAppIsKnown =
      currentApp !== "" && currentApp in APP_MODE_SUPPORT;

    const currentAppIsAllowed =
      currentAppIsKnown && allowedApps.includes(currentApp);

    if (currentAppIsAllowed) return;
    if (currentApp === nextApp) return;

    const params = new URLSearchParams(sp?.toString() ?? "");
    params.set("app", nextApp);

    const nextUrl = buildUrl(pathname, params);
    const currentUrl = buildUrl(
      pathname,
      new URLSearchParams(sp?.toString() ?? ""),
    );

    if (nextUrl !== currentUrl) {
      router.replace(nextUrl, { scroll: false });
    }
  }, [allowedApps, effectiveApp, pathname, router, sp]);

  useEffect(() => {
    const w = window as WindowWithAx;

    w.__ax_setMode = (m: Mode) => {
      setMode(m);

      const params = new URLSearchParams(sp?.toString() ?? "");
      params.set(URL_MODE_KEY, modeToUrlValue(m));
      params.delete(URL_UI_KEY);

      if (allowedApps.length > 0 && effectiveApp) {
        params.set("app", effectiveApp);
      }

      const nextUrl = buildUrl(pathname, params);

      const currentUrl = buildUrl(
        pathname,
        new URLSearchParams(sp?.toString() ?? ""),
      );

      if (nextUrl !== currentUrl) {
        router.replace(nextUrl, { scroll: false });
      }

      if (m === "conversation") {
        hydrateChatFromLastExecution();
      }
    };

    return () => {
      delete w.__ax_setMode;
    };
  }, [
    allowedApps.length,
    effectiveApp,
    hydrateChatFromLastExecution,
    pathname,
    router,
    setMode,
    sp,
  ]);

  return (
    <div className="h-full w-full transition-all duration-200 ease-out">
      {variant === "workspace" ? (
        <WorkspaceAccessGate bypass={tenantInfo.tenant === "demo"}>
          <WorkspaceRoot
            isMiniMode={isMiniMode}
            forcedAppKey={effectiveApp}
            currentTenantId={
              tenantInfo.tenant === "demo" ? null : currentTenantId
            }
            currentUserRole={
              tenantInfo.tenant === "demo" ? null : currentUserRole
            }
          />
        </WorkspaceAccessGate>
      ) : (
        <ClassicRoot isMiniMode={isMiniMode} forcedAppKey={effectiveApp} />
      )}
    </div>
  );
}

function PortalRootInner({
  initialMode,
  searchParams,
  currentTenantId = null,
  currentUserRole = null,
}: Props) {
  const sp = useSearchParams();
  const { setLang } = useI18n();
  const [toolsOpen, setToolsOpen] = useState(false);
  const mounted = useSyncExternalStore(
    subscribeClientReady,
    getClientReadySnapshot,
    getClientReadyServerSnapshot,
  );

  const tenantInfo = useMemo(() => {
    if (typeof window === "undefined") {
      return { tenant: null, env: "prod" as const };
    }

    try {
      return parseTenantInfo();
    } catch {
      return { tenant: null, env: "prod" as const };
    }
  }, []);

  const allowedApps = useMemo(() => {
    return getAllowedAppsForTenant(tenantInfo.tenant);
  }, [tenantInfo]);

  const isTenantResolved =
    tenantInfo.tenant !== null && tenantInfo.tenant.trim() !== "";

  const isDemoWechat = useMemo(() => {
    if (!mounted) {
      return false;
    }

    return isDemoContext() && isWeChatBrowser();
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    if (!isDemoWechat) return;

    const preferred = detectPreferredLanguage();
    setLang(preferred);
  }, [isDemoWechat, mounted, setLang]);

  useEffect(() => {
    if (!mounted) return;

    const localeFromUrl = sp?.get("locale");

    if (isEnabledLanguage(localeFromUrl)) {
      setLang(localeFromUrl);
      return;
    }

    const hasExplicitTenantContext =
      Boolean((sp?.get("tenant") || "").trim()) ||
      Boolean((sp?.get("dev_host") || "").trim());

    if (hasExplicitTenantContext) {
      setLang("en");
    }
  }, [mounted, sp, setLang]);

  const isMiniMode = useMemo(() => {
    return mounted && isDemoWechat;
  }, [mounted, isDemoWechat]);

  const routeState = useMemo(() => {
    return resolveInitialPortalRoute({
      sp,
      allowedApps,
      initialMode,
      isDemoHost: tenantInfo.tenant === "demo" || isDemoContext(),
      isDemoWechat,
    });
  }, [sp, allowedApps, initialMode, isDemoWechat, tenantInfo.tenant]);

  const tenantDefaultApp = getDefaultAppForTenant(tenantInfo.tenant);

  const effectiveApp = useMemo(() => {
    return routeState.effectiveApp &&
      allowedApps.includes(routeState.effectiveApp)
      ? routeState.effectiveApp
      : tenantDefaultApp;
  }, [routeState.effectiveApp, allowedApps, tenantDefaultApp]);

  if (!isTenantResolved) {
    return null;
  }

  if (!mounted) {
    return null;
  }
  console.log("[PortalRootInner]", {
    tenant: tenantInfo.tenant,
    initialMode,
    allowedApps,
    routeApp: routeState.effectiveApp,
    effectiveApp,
  });
  console.log("[PortalRootInner]", {
    href: window.location.href,
    appParam: sp?.get("app"),
    tenant: tenantInfo.tenant,
    initialMode,
    allowedApps,
    routeApp: routeState.effectiveApp,
    effectiveApp,
  });
  return (
    <PortalSessionProvider
      key={`${initialMode}:${effectiveApp ?? "none"}`}
      initialMode={initialMode}
      initialAppKey={effectiveApp}
    >
      {isMiniMode ? (
        <>
          <SchedulerMiniShell
            onBack={() => {
              if (window.history.length > 1) {
                window.history.back();
              }
            }}
            onOpenTools={() => {
              setToolsOpen(true);
            }}
          >
            <InnerPortalRoot
              initialMode={initialMode}
              searchParams={searchParams}
              currentUserRole={currentUserRole}
              isMiniMode={isMiniMode}
              isDemoWechat={isDemoWechat}
              currentTenantId={currentTenantId}
            />
          </SchedulerMiniShell>

          <SchedulerMiniToolsSheet
            open={toolsOpen}
            onClose={() => setToolsOpen(false)}
            onOpenWeekPicker={() => {
              setToolsOpen(false);
              window.dispatchEvent(
                new CustomEvent("ax:scheduler-mini-open-week-picker"),
              );
            }}
            onOpenFilters={() => {
              setToolsOpen(false);
            }}
            onOpenMasterData={() => {
              const url = new URL(window.location.href);
              url.searchParams.set("mode", "operational");
              url.searchParams.set("app", "scheduler");
              url.searchParams.set("ui", "master-data");
              window.location.href = `${url.pathname}${url.search}`;
            }}
            onOpenInsights={() => {
              setToolsOpen(false);
            }}
            onOpenConfig={() => {
              const url = new URL(window.location.href);
              url.searchParams.set("mode", "operational");
              url.searchParams.set("app", "scheduler");
              window.location.href = `${url.pathname}${url.search}`;
            }}
            onRefresh={() => {
              window.location.reload();
            }}
          />
        </>
      ) : (
        <InnerPortalRoot
          initialMode={initialMode}
          searchParams={searchParams}
          currentUserRole={currentUserRole}
          isMiniMode={isMiniMode}
          currentTenantId={currentTenantId}
        />
      )}
    </PortalSessionProvider>
  );
}

export default function PortalRoot({
  initialMode,
  searchParams,
  currentTenantId = null,
  currentUserRole = null,
}: Props) {
  return (
    <PortalRootInner
      initialMode={initialMode}
      searchParams={searchParams}
      currentTenantId={currentTenantId}
      currentUserRole={currentUserRole}
    />
  );
}
