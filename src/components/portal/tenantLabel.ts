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
   - demo.axtrace.ai?tenant=xxx          => "xxx · prod" (or "multi · prod")
   - staging-demo.axtrace.ai?tenant=xxx  => "xxx · stg"  (or "multi · stg")
   - localhost / 127.0.0.1 (any port)    => "<tenant|multi> · local"

   STRICT TYPES
   - no any
   ====================================================================== */

import { useSyncExternalStore } from "react";

export type TenantEnv = "prod" | "staging" | "local";

export type TenantInfo = {
  tenant: string; // "multi" allowed
  env: TenantEnv;
  host: string; // normalized host (no port)
};

function normalizeHost(hostWithPort: string): string {
  const h = hostWithPort.toLowerCase().trim();
  return h.includes(":") ? (h.split(":")[0] || "") : h;
}

function isLocalHost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");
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

export function parseTenantInfoFromBrowser(): TenantInfo {
  const host = normalizeHost(window.location.host);
  const url = new URL(window.location.href);
  const qpTenant = (url.searchParams.get("tenant") || "").trim().toLowerCase();

  // Local dev (port allowed)
  if (isLocalHost(host)) {
    return { tenant: qpTenant || "multi", env: "local", host };
  }

  // Entry portals: tenant via ?tenant=
  if (isEntryPortalHost(host)) {
    const env: TenantEnv = host.startsWith("staging-") ? "staging" : "prod";
    return { tenant: qpTenant || "multi", env, host };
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