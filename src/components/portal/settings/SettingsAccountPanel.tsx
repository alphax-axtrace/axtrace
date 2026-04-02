"use client";

/* ======================================================================
   src/components/portal/settings/SettingsAccountPanel.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Enterprise-style account summary panel for Settings modal.

   This component provides:
   - canonical tenant label using tenantLabel.ts
   - reusable enterprise account card layout
   - no hardcoded MVP/app-specific wording
   - translation-safe rendering

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-27
   - REPLACE: simple account card with reusable enterprise account card
   - REMOVE: hardcoded MVP-specific wording
   - KEEP: tenant label source aligned with portal tenant badge
   - KEEP: no break to other settings modal logic
   ====================================================================== */

import { useMemo } from "react";
import { useTenantLabel } from "@/components/portal/tenantLabel";

function parseTenantParts(label: string): {
  tenantName: string;
  environmentLabel: string;
} {
  const normalized = label.trim();

  if (!normalized) {
    return {
      tenantName: "unknown",
      environmentLabel: "local",
    };
  }

  const parts = normalized.split(" · ").map((part) => part.trim());

  return {
    tenantName: parts[0] || "unknown",
    environmentLabel: parts[1] || "local",
  };
}

export default function SettingsAccountPanel({
  t,
}: {
  t: (key: string) => string;
}) {
  const tenantLabel = useTenantLabel();

  const { tenantName, environmentLabel } = useMemo(
    () => parseTenantParts(tenantLabel),
    [tenantLabel]
  );

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-5 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
            {t("settings.accountSummary")}
          </div>

          <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0">
              <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                {tenantName}
              </div>

              <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {t("settings.enterpriseWorkspace")}
              </div>
            </div>

            <div
              className="inline-flex items-center gap-2 self-start rounded-full border bg-background/80 px-3 py-1.5 text-xs shadow-sm backdrop-blur"
              aria-label="settings-tenant-badge"
              title={tenantLabel}
            >
              <span className="text-[12px] opacity-70">⚙</span>
              <span className="font-mono">{tenantLabel}</span>
            </div>
          </div>
        </div>

        <div className="px-6 py-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t("settings.tenant")}
              </div>
              <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                {tenantName}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t("settings.environment")}
              </div>
              <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                {environmentLabel}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t("settings.version")}
              </div>
              <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                v1.0
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}