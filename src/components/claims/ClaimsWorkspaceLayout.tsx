"use client";

/* ======================================================================
   src/components/claims/ClaimsWorkspaceLayout.tsx

   CHANGELOG (2026-03-24 +08:00)
   ----------------------------------------------------------------------
   i18n PATCH (Claims MVP Phase 1)

   - ✅ FIX: remove hardcoded default "Claims Agent"
   - ✅ FIX: remove hardcoded fallback "Ready"
   - ✅ FIX: replace literal "Workspace: " with i18n label
   - ✅ USE: useI18n() for translated display strings
   - ✅ KEEP: props, layout, and rendering behavior unchanged
   - ✅ NO LOGIC CHANGE: display-layer patch only

   ====================================================================== */

import { useI18n } from "@/i18n/LanguageProvider";

export default function ClaimsWorkspaceLayout({
  title,
  subtitle,
  workspace = "MAIN",
  leftPanel,
  children,
}: {
  title?: string;
  subtitle?: string;
  workspace?: string;
  leftPanel?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useI18n();

  const resolvedTitle = title || t("platform.claimsAgent");
  const resolvedSubtitle = subtitle || t("common.ready");

  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-4 lg:px-6 py-3 sm:py-4 pb-28 sm:pb-6 space-y-3">
      <div
        className="rounded-2xl border px-4 py-3"
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-panel)",
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm sm:text-base font-semibold">{resolvedTitle}</div>
            <div className="text-xs mt-1 opacity-70">{resolvedSubtitle}</div>
          </div>
          <div className="text-xs opacity-70">
            {t("platform.workspace")}: {workspace}
          </div>
        </div>
      </div>

      {leftPanel ? (
        <div className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-4 items-start">
          <div className="min-w-0">{leftPanel}</div>
          <div className="min-w-0">{children}</div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}