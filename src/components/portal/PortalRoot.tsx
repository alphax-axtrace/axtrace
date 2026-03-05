"use client";

/* ======================================================================
   src/components/portal/PortalRoot.tsx
   --------------------------------------------------------------
   PURPOSE
   ----------------------------------------------------------------------
   AxTrace portal root component. Chooses which UI to render:
   - WorkspaceRoot (operational mode)
   - ClassicRoot   (conversation mode)

   Mode resolution order:
   1) URL params (?mode=...) override
   2) SSR-provided initialMode as fallback

   ======================================================================

   CHANGELOG (2026-03-05)
   - FIX: removed setState inside effect for tenant detection
   - Uses useSyncExternalStore for window.location snapshot
   - Avoids cascading render warning
   - Tenant label available for BOTH modes
   - No hydration mismatch
   - Strict types (no any)
   ====================================================================== */

import React, {
  useMemo,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import ClassicRoot from "./classic/ClassicRoot";
import WorkspaceRoot from "./workspace/WorkspaceRoot";

import {
  PortalSessionProvider,
  usePortalSession,
  type Mode,
} from "@/components/portal/state/PortalSessionStore";

/* =========================================================
   Types
   ========================================================= */

export type UiVariant = "classic" | "workspace";
export type InitialMode = "operational" | "conversation";

type Props = {
  initialMode: InitialMode;
};

type WindowWithAx = Window & {
  __ax_setMode?: (m: Mode) => void;
  __ax_tenantLabel?: string;
};

/* =========================================================
   URL constants
   ========================================================= */

const URL_MODE_KEY = "mode";
const URL_UI_KEY = "ui";

const URL_MODE_OPERATIONAL = "operational";
const URL_MODE_CONVERSATION = "conversation";
const URL_MODE_CONVERSATIONAL_LEGACY = "conversational";

/* =========================================================
   Mode helpers
   ========================================================= */

function normalizeModeFromUrl(raw: string): Mode | null {
  const m = raw.toLowerCase().trim();

  if (m === URL_MODE_OPERATIONAL) return "operational";
  if (m === URL_MODE_CONVERSATION) return "conversation";
  if (m === URL_MODE_CONVERSATIONAL_LEGACY) return "conversation";

  return null;
}

function modeFromParams(sp: URLSearchParams | null): Mode | null {
  if (!sp) return null;

  const modeRaw = sp.get(URL_MODE_KEY);

  if (modeRaw) {
    const normalized = normalizeModeFromUrl(modeRaw);
    if (normalized) return normalized;
  }

  const ui = (sp.get(URL_UI_KEY) || "").toLowerCase().trim();

  if (ui === "workspace") return "operational";
  if (ui === "classic") return "conversation";

  return null;
}

function modeToUrlValue(m: Mode): string {
  return m === "operational"
    ? URL_MODE_OPERATIONAL
    : URL_MODE_CONVERSATION;
}

function variantFromMode(mode: Mode): UiVariant {
  return mode === "operational" ? "workspace" : "classic";
}

function buildUrl(pathname: string, params: URLSearchParams): string {
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/* =========================================================
   Tenant helpers
   ========================================================= */

type TenantEnv = "prod" | "staging" | "local";

type TenantInfo = {
  tenant: string;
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
  const qpTenant = (url.searchParams.get("tenant") || "")
    .trim()
    .toLowerCase();

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".localhost")
  ) {
    return { tenant: qpTenant || "multi", env: "local" };
  }

  if (isEntryPortalHost(host)) {
    const env: TenantEnv = host.startsWith("staging-")
      ? "staging"
      : "prod";

    return { tenant: qpTenant || "multi", env };
  }

  if (host.startsWith("staging-") && host.endsWith(".axtrace.ai")) {
    const first = host.split(".")[0] || "";
    const tenant = first.replace("staging-", "") || "multi";

    return { tenant, env: "staging" };
  }

  if (host.endsWith(".axtrace.ai")) {
    const tenant = host.split(".")[0] || "multi";
    return { tenant, env: "prod" };
  }

  return { tenant: qpTenant || "multi", env: "prod" };
}

function tenantLabelFromInfo(info: TenantInfo): string {
  return `${info.tenant} · ${envShort(info.env)}`;
}

/* =========================================================
   Location subscription (React external store pattern)
   ========================================================= */

function subscribeLocation(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener("hashchange", cb);

  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener("hashchange", cb);
  };
}

function getLocationSnapshot(): string {
  return window.location.href;
}

function getServerSnapshot(): string {
  return "";
}

/* =========================================================
   Inner
   ========================================================= */

function InnerPortalRoot({ initialMode }: Props) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { setMode, hydrateChatFromLastExecution } =
    usePortalSession();

  /* =========================================================
     Resolve mode
  ========================================================= */

  const resolvedMode: Mode = useMemo(() => {
    const fromUrl = modeFromParams(sp);
    return fromUrl ?? initialMode;
  }, [sp, initialMode]);

  const variant = useMemo(
    () => variantFromMode(resolvedMode),
    [resolvedMode]
  );

  /* =========================================================
     Sync store once (anti flicker)
  ========================================================= */

  const syncedRef = useRef(false);

  useEffect(() => {
    if (syncedRef.current) return;

    syncedRef.current = true;

    setMode(resolvedMode);

    if (resolvedMode === "conversation") {
      hydrateChatFromLastExecution();
    }
  }, [resolvedMode, setMode, hydrateChatFromLastExecution]);

  /* =========================================================
     Tenant label via external store
  ========================================================= */

  useSyncExternalStore(
    subscribeLocation,
    getLocationSnapshot,
    getServerSnapshot
  );

  const tenantLabel = useMemo(() => {
    try {
      const info = parseTenantInfo();
      return tenantLabelFromInfo(info);
    } catch {
      return "multi · prod";
    }
  }, []);

  useEffect(() => {
    const w = window as WindowWithAx;
    w.__ax_tenantLabel = tenantLabel;

    return () => {
      delete w.__ax_tenantLabel;
    };
  }, [tenantLabel]);

  /* =========================================================
     Global mode switch
  ========================================================= */

  useEffect(() => {
    const w = window as WindowWithAx;

    w.__ax_setMode = (m: Mode) => {
      setMode(m);

      const params = new URLSearchParams(sp?.toString() ?? "");
      params.set(URL_MODE_KEY, modeToUrlValue(m));
      params.delete(URL_UI_KEY);

      const nextUrl = buildUrl(pathname, params);

      const currentUrl = buildUrl(
        pathname,
        new URLSearchParams(sp?.toString() ?? "")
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
  }, [hydrateChatFromLastExecution, pathname, router, setMode, sp]);

  return (
    <div className="h-full w-full transition-all duration-200 ease-out">
      {variant === "workspace" ? (
        <WorkspaceRoot />
      ) : (
        <ClassicRoot />
      )}
    </div>
  );
}

/* =========================================================
   Root
   ========================================================= */

export default function PortalRoot({ initialMode }: Props) {
  return (
    <PortalSessionProvider initialMode={initialMode}>
      <InnerPortalRoot initialMode={initialMode} />
    </PortalSessionProvider>
  );
}