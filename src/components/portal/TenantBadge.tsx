"use client";

/* ======================================================================
   src/components/portal/TenantBadge.tsx
   --------------------------------------------------------------
   Small “GPT-style” badge shown bottom-left to indicate:
   - tenant slug
   - env (staging/prod)

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - Replaced duplicated hostname parsing with canonical resolver:
       resolveTenant(host, href)
   - Fix: staging-demo.axtrace.ai shows "demo • stg" (not "multi • stg")
   - Fix: staging-app.axtrace.ai?tenant=infinix shows "infinix • stg"

   2026-03-05 (latest)
   - Exported helper getTenantBadgeLabel() so Sidebar/Settings tooltip
     can reuse the exact same label logic without duplicating parsing.
   ====================================================================== */

import React, { useMemo } from "react";
import { resolveTenant } from "@/tenants/resolveTenant";

type Variant = "pill" | "header";

type Props = {
  variant?: Variant;
  className?: string;

  /** If true, hides the badge in prod env. Default: false */
  hideInProd?: boolean;
};

function envShort(env: "prod" | "staging") {
  return env === "staging" ? "stg" : "prd";
}

/**
 * Shared label builder (string), used by:
 * - TenantBadge component itself
 * - Sidebar / Settings tooltip (via import)
 */
export function getTenantBadgeLabel(host: string, href: string): string {
  const { tenant, env } = resolveTenant(host, href);
  return `${tenant} • ${envShort(env)}`;
}

/** Client-only convenience (safe for "use client" callers) */
export function getTenantBadgeLabelFromBrowser(): string {
  if (typeof window === "undefined") return "app • prd";
  return getTenantBadgeLabel(window.location.host, window.location.href);
}

export default function TenantBadge({
  variant = "pill",
  className,
  hideInProd = false,
}: Props) {
  const info = useMemo(() => {
    const host = window.location.host;
    const href = window.location.href;
    const resolved = resolveTenant(host, href);
    return { ...resolved, label: getTenantBadgeLabel(host, href) };
  }, []);

  if (hideInProd && info.env === "prod") return null;

  if (variant === "header") {
    return (
      <span className={className ?? "select-none text-xs opacity-70"}>
        {info.label}
      </span>
    );
  }

  return (
    <div
      className={
        className ??
        "fixed bottom-3 left-3 z-[9999] select-none rounded-full border bg-background/80 px-3 py-1 text-xs shadow-sm backdrop-blur"
      }
      aria-label="tenant-badge"
      title={info.label}
    >
      <span className="font-mono">{info.label}</span>
    </div>
  );
}