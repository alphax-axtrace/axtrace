"use client";

/* ======================================================================
   src/components/portal/TenantBadge.tsx
   --------------------------------------------------------------
   Small “GPT-style” badge shown bottom-left to indicate:
   - tenant slug
   - env (staging/prod/local)

   MVP logic:
   - Prefer ?tenant= query param (entry portal testing)
   - Else derive from hostname patterns
   ====================================================================== */

import React, { useMemo } from "react";
import { useSearchParams } from "next/navigation";

type TenantEnv = "local" | "staging" | "prod";

type TenantBadgeInfo = {
  tenant: string;
  env: TenantEnv;
  host: string;
};

function normalizeHost(host: string): string {
  const h = host.toLowerCase().trim();
  return h.includes(":") ? h.split(":")[0] : h;
}

function inferEnvFromHost(host: string): TenantEnv {
  if (host === "localhost" || host.endsWith(".localhost")) return "local";
  if (host.startsWith("staging-")) return "staging";
  return "prod";
}

function tenantFromHost(host: string): string {
  // staging-<tenant>.axtrace.ai
  if (host.startsWith("staging-") && host.endsWith(".axtrace.ai")) {
    const first = host.split(".")[0]; // staging-xxx
    const slug = first.replace("staging-", "");
    return slug || "(none)";
  }

  // <tenant>.axtrace.ai
  if (host.endsWith(".axtrace.ai")) {
    const slug = host.split(".")[0];
    // entry portals
    if (slug === "app" || slug === "demo") return "(none)";
    return slug || "(none)";
  }

  return "(none)";
}

export default function TenantBadge() {
  const sp = useSearchParams();

  const info: TenantBadgeInfo = useMemo(() => {
    const host = normalizeHost(window.location.host);
    const env = inferEnvFromHost(host);

    const qpTenant = (sp?.get("tenant") || "").trim().toLowerCase();
    const tenant = qpTenant || tenantFromHost(host);

    return { tenant, env, host };
  }, [sp]);

  // Optional: show only in non-prod
  // if (info.env === "prod") return null;

  return (
    <div className="fixed bottom-3 left-3 z-[9999] select-none rounded-full border bg-background/80 px-3 py-1 text-xs shadow-sm backdrop-blur">
      <span className="font-medium">Tenant:</span>{" "}
      <span className="font-mono">{info.tenant}</span>
      <span className="mx-2 opacity-50">•</span>
      <span className="font-medium">Env:</span>{" "}
      <span className="font-mono">{info.env}</span>
    </div>
  );
}