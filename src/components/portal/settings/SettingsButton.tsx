"use client";

/* ======================================================================
   src/components/portal/settings/SettingsButton.tsx
   --------------------------------------------------------------
   CHANGELOG (local timestamp: 2026-03-05 06:xx +08:00)
   - ✅ FIX: Props now support `variant` + `tenantLabel` (strict types)
   - ✅ Backward compatible: default behavior unchanged (gear icon)
   - ✅ NEW: `variant="pill"` renders tenant pill that opens SettingsModal
   - ✅ Tooltip: collapsed icon can show tenant/env in title/hover
   - ✅ Preserves ref handle type (SettingsButtonHandle)

   2026-03-05 (latest)
   - ✅ FIX: If tenantLabel is not provided, compute canonical label from browser
     (uses TenantBadge helper → resolveTenant(host, href)).
     Prevents stale/wrong "multi" label in tooltip/pill across pages.
   ====================================================================== */

import React, { forwardRef, useImperativeHandle, useMemo, useState } from "react";
import SettingsModal from "./SettingsModal";
import { getTenantBadgeLabelFromBrowser } from "@/components/portal/TenantBadge";

type ThemePref = "light" | "dark" | "system";

export type SettingsButtonVariant = "icon" | "pill";

export type SettingsButtonHandle = {
  open: () => void;
};

type Props = {
  collapsed?: boolean;
  className?: string;

  /** optional render style */
  variant?: SettingsButtonVariant;

  /**
   * Optional label used for:
   * - pill text (e.g. "infinix • stg")
   * - collapsed tooltip (e.g. "Settings • infinix • stg")
   *
   * If omitted, we compute it from the browser URL.
   */
  tenantLabel?: string;
};

function readThemePref(): ThemePref {
  try {
    const saved = localStorage.getItem("ax_theme");
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
  } catch {
    // ignore (iOS private mode / blocked storage)
  }
  return "system";
}

function shortTenantLabel(label?: string): string {
  const s = (label || "").trim();
  if (!s) return "";
  // Keep it compact; Sidebar pill area is tight.
  return s.length > 22 ? `${s.slice(0, 21)}…` : s;
}

const SettingsButton = forwardRef<SettingsButtonHandle, Props>(function SettingsButton(
  { collapsed, className, variant, tenantLabel }: Props,
  ref
) {
  const isCollapsed = Boolean(collapsed);

  // Default variant:
  // - collapsed sidebar => icon
  // - expanded sidebar => icon (caller can switch to pill)
  const v: SettingsButtonVariant = variant ?? "icon";

  const [open, setOpen] = useState<boolean>(false);
  const [initialThemePref, setInitialThemePref] = useState<ThemePref>("system");

  // Required by SettingsModal props: openKey forces a clean remount per open
  const [openKey, setOpenKey] = useState<number>(0);

  // ✅ Canonical effective label (self-healing)
  const effectiveTenantLabel = useMemo(() => {
    const passed = (tenantLabel || "").trim();
    if (passed) return passed;

    // client-only safe (this file is "use client")
    return getTenantBadgeLabelFromBrowser();
  }, [tenantLabel]);

  const tooltip = useMemo(() => {
    const t = shortTenantLabel(effectiveTenantLabel);
    if (!t) return "Settings";
    return `Settings • ${t}`;
  }, [effectiveTenantLabel]);

  const openSettings = () => {
    setInitialThemePref(readThemePref());
    setOpenKey((k) => k + 1);
    setOpen(true);
  };

  useImperativeHandle(
    ref,
    () => ({
      open: openSettings,
    }),
    []
  );

  const pillText = useMemo(() => {
    const t = shortTenantLabel(effectiveTenantLabel);
    return t || "settings";
  }, [effectiveTenantLabel]);

  return (
    <>
      <div className={["relative group overflow-visible", className ?? ""].join(" ")}>
        {v === "pill" ? (
          <button
            onClick={openSettings}
            type="button"
            aria-label="Open settings"
            title={tooltip}
            className={[
              "inline-flex items-center gap-2",
              "h-9 rounded-full px-3",
              "border border-[var(--ax-border-active)]",
              "bg-[var(--ax-panel)]",
              "hover:bg-[var(--ax-panel-2)] transition",
              "max-w-[180px] truncate",
            ].join(" ")}
            style={{ WebkitTapHighlightColor: "transparent" }}
          >
            {/* small gear icon */}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-[var(--ax-muted)] shrink-0"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.18.08.37.12.56.12H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>

            <span className="text-[11px] font-mono truncate">{pillText}</span>
          </button>
        ) : (
          <button
            onClick={openSettings}
            type="button"
            aria-label="Open settings"
            title={tooltip}
            className={[
              "flex items-center justify-center",
              isCollapsed ? "h-10 w-10 rounded-xl" : "h-9 w-9 rounded-lg",
              "border border-[var(--ax-border-active)]",
              "bg-[var(--ax-panel)]",
              "hover:bg-[var(--ax-panel-2)] transition",
            ].join(" ")}
            style={{ WebkitTapHighlightColor: "transparent" }}
          >
            {/* SVG gear icon */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-[var(--ax-muted)]"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.18.08.37.12.56.12H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
        )}

        {/* Hover label ABOVE icon (only when expanded + icon mode) */}
        {!isCollapsed && v === "icon" ? (
          <div
            className={[
              "pointer-events-none absolute left-1/2 bottom-full -translate-x-1/2 mb-2 z-[9999]",
              "opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all",
              "rounded-md border border-[var(--ax-border-active)]",
              "bg-[var(--ax-panel)] px-2 py-1 text-xs font-medium shadow-lg",
            ].join(" ")}
            style={{ color: "var(--ax-text)" }}
          >
            {effectiveTenantLabel ? `Settings • ${shortTenantLabel(effectiveTenantLabel)}` : "Settings"}
          </div>
        ) : null}
      </div>

      <SettingsModal
        open={open}
        onClose={() => setOpen(false)}
        initialThemePref={initialThemePref}
        openKey={openKey}
      />
    </>
  );
});

export default SettingsButton;