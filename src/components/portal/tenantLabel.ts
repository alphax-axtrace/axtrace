"use client";

/* ======================================================================
   src/components/portal/tenantLabel.ts
   --------------------------------------------------------------
   PURPOSE
   - Provide a canonical tenant label for UI chrome in ANY mode:
     "<tenant> · prod" | "<tenant> · stg" | "<tenant> · local"
   - SSR-safe without hydration mismatch:
     uses useSyncExternalStore (server snapshot is stable)

   RULES
   - <tenant>.axtrace.ai                 => "<tenant> · prod"
   - staging-<tenant>.axtrace.ai         => "<tenant> · stg"
   - app.axtrace.ai?tenant=xxx           => "xxx · prod" (or "multi · prod")
   - staging-app.axtrace.ai?tenant=xxx   => "xxx · stg"  (or "multi · stg")
   - demo.axtrace.ai                     => "demo · prod"
   - staging-demo.axtrace.ai             => "demo · stg"
   - demo.axtrace.ai?tenant=xxx          => "xxx · prod" (or "demo · prod" if missing)
   - staging-demo.axtrace.ai?tenant=xxx  => "xxx · stg"  (or "demo · stg" if missing)
   - localhost / 127.0.0.1 (any port)    => "<tenant|multi> · local"

   STRICT TYPES
   - no any

   ======================================================================

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - Initial SSR-safe tenant label hook using useSyncExternalStore.

   2026-03-09
   - FIX: demo hosts should default to tenant "demo" (not "multi") when
     no ?tenant= is provided.
     • demo.axtrace.ai           => demo · prod
     • staging-demo.axtrace.ai   => demo · stg
   - FIX: normalizeHost now also handles comma-separated values and
     accidental protocol/path fragments defensively.
   - Keeps SSR snapshot stable (no hydration mismatch), no any.
   ====================================================================== */

import { useSyncExternalStore } from "react";

export type TenantEnv = "prod" | "staging" | "local";

export type TenantInfo = {
  tenant: string; // "multi" allowed
  env: TenantEnv;
  host: string; // normalized host (no port)
};

/* ----------------------------------------------------------------------
   Host normalization (defensive)
------------------------------------------------------------------------ */

function firstValue(v: string): string {
  const first = v.split(",")[0];
  return (first || "").trim();
}

function normalizeHost(hostLike: string): string {
  // hostLike might be: "staging-demo.axtrace.ai:443", or even "https://x/y"
  let h = firstValue(hostLike).toLowerCase().trim();

  if (h.startsWith("http://")) h = h.slice("http://".length);
  if (h.startsWith("https://")) h = h.slice("https://".length);

  const slashIdx = h.indexOf("/");
  if (slashIdx !== -1) h = h.slice(0, slashIdx);

  const colonIdx = h.indexOf(":");
  if (colonIdx !== -1) h = h.slice(0, colonIdx);

  return h.trim();
}

function isLocalHost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");
}

function envShort(env: TenantEnv): "prod" | "stg" | "local" {
  if (env === "staging") return "stg";
  if (env === "local") return "local";
  return "prod";
}

/* ----------------------------------------------------------------------
   Browser parser
------------------------------------------------------------------------ */

export function parseTenantInfoFromBrowser(): TenantInfo {
  const host = normalizeHost(window.location.host);

  // Avoid throwing on weird URLs; URL() can still fail in some edge cases.
  let qpTenant = "";
  try {
    const url = new URL(window.location.href);
    qpTenant = (url.searchParams.get("tenant") || "").trim().toLowerCase();
  } catch {
    qpTenant = "";
  }

  // Local dev (port allowed)
  if (isLocalHost(host)) {
    return { tenant: qpTenant || "multi", env: "local", host };
  }

  // Demo environments (SPECIAL DEFAULT = "demo")
  // IMPORTANT: demo host should not show "multi" by default.
  if (host === "demo.axtrace.ai") {
    return { tenant: qpTenant || "demo", env: "prod", host };
  }

  if (host === "staging-demo.axtrace.ai") {
    return { tenant: qpTenant || "demo", env: "staging", host };
  }

  // Entry portals: tenant via ?tenant= (default multi)
  if (host === "app.axtrace.ai") {
    return { tenant: qpTenant || "multi", env: "prod", host };
  }

  if (host === "staging-app.axtrace.ai") {
    return { tenant: qpTenant || "multi", env: "staging", host };
  }

  // staging-<tenant>.axtrace.ai
  if (host.startsWith("staging-") && host.endsWith(".axtrace.ai")) {
    const first = host.split(".")[0] || ""; // e.g. "staging-alphaxtec"
    const tenant = first.replace("staging-", "").trim() || "multi";
    return { tenant, env: "staging", host };
  }

  // <tenant>.axtrace.ai
  if (host.endsWith(".axtrace.ai")) {
    const tenant = (host.split(".")[0] || "").trim() || "multi";
    return { tenant, env: "prod", host };
  }

  // Fallback
  return { tenant: qpTenant || "multi", env: "prod", host };
}

export function tenantLabelFromInfo(info: TenantInfo): string {
  return `${info.tenant || "multi"} · ${envShort(info.env)}`;
}

/**
 * SSR-safe tenant label hook.
 * - server snapshot: "multi · prod" (stable)
 * - client snapshot: computed from window.location
 */
export function useTenantLabel(): string {
  return useSyncExternalStore(
    () => {
      // no external subscription needed; we just need a stable SSR/client snapshot
      return () => {};
    },
    () => {
      try {
        return tenantLabelFromInfo(parseTenantInfoFromBrowser());
      } catch {
        return "multi · prod";
      }
    },
    () => "multi · prod"
  );
}