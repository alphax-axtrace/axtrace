"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerDrawer.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Shared right-side scheduler drawer shell for assignment and review flows.

   This component provides:
   - reusable right-side overlay drawer
   - consistent header with title / subtitle / actions / close
   - content container for scheduler drawer workflows
   - shared presentation for assign and replace workflows

   Intended usage:
   - Assign Open Shift flow
   - Replace Assigned Worker flow
   - future scheduler review / inspector drawers

   DESIGN NOTES
   ----------------------------------------------------------------------
   - keeps board/workspace context visible during operations
   - avoids duplicated drawer shell logic across scheduler surfaces
   - separates shell-level layout from feature-specific content
   - content component should own internal vertical scroll behavior

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-19
   - ✅ ADD: extract shared SchedulerDrawer from workspace-local drawer implementation
   - ✅ ADD: support reusable scheduler right-side drawer shell with actions slot
   - ✅ KEEP: existing overlay, close, and scroll behavior unchanged by default
   - ✅ UPDATE: refine shared drawer shell spacing and header alignment for assign / replace consistency
   - ✅ FIX: remove drawer-body scrolling so feature content owns vertical scroll behavior
   - ✅ UPDATE: widen default drawer width for worker assignment workflows
   ====================================================================== */

import React from "react";

export default function SchedulerDrawer(props: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
  widthClassName?: string;
}) {
  const {
    open,
    title,
    subtitle,
    onClose,
    actions,
    children,
    widthClassName = "w-[560px] max-w-[96vw]",
  } = props;

  return (
    <div
      className={[
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none",
      ].join(" ")}
      aria-hidden={!open}
    >
      <div
        className={[
          "absolute inset-0 bg-black/20 transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0",
        ].join(" ")}
        onClick={onClose}
      />

      <div
        className={[
          "absolute right-0 top-0 h-full",
          widthClassName,
          "flex flex-col bg-white shadow-2xl transition-transform duration-200 ease-out dark:bg-slate-950",
          "border-l border-slate-200 dark:border-slate-800",
          open ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="shrink-0 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </div>

              {subtitle ? (
                <div className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {subtitle}
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {actions}

              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900/40"
                onClick={onClose}
                aria-label="Close"
                title="Close"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden p-4">
          {children}
        </div>
      </div>
    </div>
  );
}