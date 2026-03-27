"use client";

/* ======================================================================
   SettingsAccountPanel.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Clean account summary panel (WOW-ready)

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-27
   - REMOVE: repeated "Account" labels
   - IMPROVE: clean hero layout
   - ALIGN: tenant label with portal badge
   ====================================================================== */

import { useTenantLabel } from "@/components/portal/tenantLabel";

export default function SettingsAccountPanel({
  t,
}: {
  t: (key: string) => string;
}) {
  const tenantLabel = useTenantLabel();

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
        
        {/* 🔥 HERO (no repeated label) */}
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t("settings.account")}
            </div>

            <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">
              {tenantLabel.split(" · ")[0]}
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-xs shadow-sm backdrop-blur">
            <span className="text-[12px] opacity-70">⚙</span>
            <span className="font-mono">{tenantLabel}</span>
          </div>
        </div>

        {/* 🔥 VERSION (secondary, not competing) */}
        <div className="mt-4 inline-flex items-center rounded-full border bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          v1.0
        </div>
      </div>
    </div>
  );
}