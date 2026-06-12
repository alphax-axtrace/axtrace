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
   - localhost / 127.0.0.1 (any port)    => "<tenant|demo> · local"
   - localhost with ?dev_host=...        => resolve label as if browsing that host,
                                            but keep env as "local"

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

   2026-03-17
   - FIX: localhost should default to "demo · local" instead of
     "multi · local" when no ?tenant= is provided.
   - ADD: dev_host-aware label parsing for local simulation.
     Example:
       http://localhost:3000/?dev_host=staging-alphaxtec.axtrace.ai&tenant=alphaxtec
       => alphaxtec · local
     Example:
       http://localhost:3000/?dev_host=staging-app.axtrace.ai&tenant=infinix
       => infinix · local
   - KEEP: local simulation uses local environment label even when dev_host
     points to staging/prod hostnames.

   ====================================================================== */

import { useSyncExternalStore } from "react";

export type TenantEnv = "prod" | "staging" | "local";

export type TenantInfo = {
  tenant: string | null;
  env: TenantEnv;
  host: string;
};

/* ----------------------------------------------------------------------
   Host normalization (defensive)
------------------------------------------------------------------------ */

function firstValue(v: string): string {
  const first = v.split(",")[0];
  return (first || "").trim();
}

function normalizeHost(hostLike: string): string {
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
  return (
    host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost")
  );
}

function envShort(env: TenantEnv): "prod" | "stg" | "local" {
  if (env === "staging") return "stg";
  if (env === "local") return "local";
  return "prod";
}

/* ----------------------------------------------------------------------
   Shared parser helpers
------------------------------------------------------------------------ */

function getTenantFromHost(host: string, qpTenant: string): string | null {
  // Demo environments (SPECIAL DEFAULT = "demo")
  if (host === "demo.axtrace.ai" || host === "staging-demo.axtrace.ai") {
    return qpTenant || "demo";
  }

  // Entry portals: tenant via ?tenant= (default multi)
  if (host === "app.axtrace.ai" || host === "staging-app.axtrace.ai") {
    return qpTenant || null;
  }

  // staging-<tenant>.axtrace.ai
  if (host.startsWith("staging-") && host.endsWith(".axtrace.ai")) {
    const first = host.split(".")[0] || "";
    return first.replace("staging-", "").trim() || "multi";
  }

  // <tenant>.axtrace.ai
  if (host.endsWith(".axtrace.ai")) {
    return (host.split(".")[0] || "").trim() || "multi";
  }

  return qpTenant || "multi";
}

/* ----------------------------------------------------------------------
   Browser parser
------------------------------------------------------------------------ */

export function parseTenantInfoFromBrowser(): TenantInfo {
  const actualHost = normalizeHost(window.location.host);

  let qpTenant = "";
  let qpDevHost = "";

  try {
    const url = new URL(window.location.href);
    qpTenant = (url.searchParams.get("tenant") || "").trim().toLowerCase();
    qpDevHost = normalizeHost(url.searchParams.get("dev_host") || "");
  } catch {
    qpTenant = "";
    qpDevHost = "";
  }

  const local = isLocalHost(actualHost);

  // For localhost testing, allow dev_host to drive tenant inference,
  // but keep env = local for UI clarity.
  const effectiveHost = local && qpDevHost ? qpDevHost : actualHost;

  if (local) {
    const tenant =
      qpTenant || (qpDevHost ? getTenantFromHost(qpDevHost, "") : "") || "demo";

    return {
      tenant,
      env: "local",
      host: effectiveHost || actualHost,
    };
  }

  if (effectiveHost === "demo.axtrace.ai") {
    return { tenant: qpTenant || "demo", env: "prod", host: effectiveHost };
  }

  if (effectiveHost === "staging-demo.axtrace.ai") {
    return { tenant: qpTenant || "demo", env: "staging", host: effectiveHost };
  }

  if (effectiveHost === "app.axtrace.ai") {
    return { tenant: qpTenant || "multi", env: "prod", host: effectiveHost };
  }

  if (effectiveHost === "staging-app.axtrace.ai") {
    return { tenant: qpTenant || "multi", env: "staging", host: effectiveHost };
  }

  if (
    effectiveHost.startsWith("staging-") &&
    effectiveHost.endsWith(".axtrace.ai")
  ) {
    const first = effectiveHost.split(".")[0] || "";
    const tenant = first.replace("staging-", "").trim() || null;
    return { tenant, env: "staging", host: effectiveHost };
  }

  if (effectiveHost.endsWith(".axtrace.ai")) {
    const tenant = (effectiveHost.split(".")[0] || "").trim() || null;
    return { tenant, env: "prod", host: effectiveHost };
  }

  return { tenant: qpTenant || null, env: "prod", host: effectiveHost };
}

export function tenantLabelFromInfo(info: TenantInfo): string {
  return info.tenant
    ? `${info.tenant} · ${envShort(info.env)}`
    : `AxTrace · ${envShort(info.env)}`;
}

/**
 * SSR-safe tenant label hook.
 * - server snapshot: "multi · prod" (stable)
 * - client snapshot: computed from window.location
 */
export function useTenantLabel(): string {
  return useSyncExternalStore(
    () => {
      return () => {};
    },
    () => {
      try {
        return tenantLabelFromInfo(parseTenantInfoFromBrowser());
      } catch {
        return "AxTrace · prod";
      }
    },
    () => "AxTrace · prod",
  );
}
