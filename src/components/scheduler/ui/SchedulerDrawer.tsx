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

   2026-03-20
  - ✅ ADD: optional `footer` slot for sticky bottom action area
  - ✅ UPDATE: header is now sticky (top-0) for stable decision context
  - ✅ UPDATE: layout supports header / body / footer separation
  - ✅ KEEP: existing props and usage fully backward compatible
  - ✅ KEEP: no change to scheduling logic or WorkerPicker integration

  2026-05-23
   - CHANGE: update drawer header title from "Assign" to "Shift Action"
   - CHANGE: align drawer entry point with Shift Action execution context (not assignment-only context)
   - KEEP: drawer open/close behavior, animation, and layout unchanged
   - KEEP: existing slot selection and injection into WorkerPicker unchanged
   - RESULT: Drawer positioning and naming now reflect execution workflow instead of assignment-only flow
   ====================================================================== */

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
   - optional footer slot for sticky action area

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
   - header/footer stay visually stable while inner content scrolls

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-19
   - ✅ ADD: extract shared SchedulerDrawer from workspace-local drawer implementation
   - ✅ ADD: support reusable scheduler right-side drawer shell with actions slot
   - ✅ KEEP: existing overlay, close, and scroll behavior unchanged by default
   - ✅ UPDATE: refine shared drawer shell spacing and header alignment for assign / replace consistency
   - ✅ FIX: remove drawer-body scrolling so feature content owns vertical scroll behavior
   - ✅ UPDATE: widen default drawer width for worker assignment workflows

   2026-03-20
   - ✅ ADD: optional footer slot for sticky bottom action area
   - ✅ UPDATE: header made sticky for stronger decision-panel UX
   - ✅ UPDATE: shell layout prepared for header / body / footer separation
   - ✅ KEEP: existing props backward compatible
   ====================================================================== */

import React from "react";

export default function SchedulerDrawer(props: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  widthClassName?: string;
  closeLabel?: string;
}) {
  const {
    open,
    title,
    subtitle,
    onClose,
    actions,
    footer,
    children,
    widthClassName = "w-screen max-w-[1180px] sm:w-[96vw] lg:w-[1040px] xl:w-[1180px]",
    closeLabel = "Close",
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
          "absolute inset-0 transition-opacity duration-200",
          "bg-slate-950/30 backdrop-blur-[1px]",
          open ? "opacity-100" : "opacity-0",
        ].join(" ")}
        onClick={onClose}
      />

      <div
        className={[
          "absolute right-0 top-0 h-full",
          widthClassName,
          "flex flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-out dark:border-slate-800 dark:bg-slate-950",
          open ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sticky top-0 z-10 shrink-0 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </div>

              {subtitle ? (
                <div className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {subtitle}
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {actions}

              <button
                type="button"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900/40"
                onClick={onClose}
                aria-label={closeLabel}
                title={closeLabel}
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden px-4 py-3">
          {children}
        </div>

        {footer ? (
          <div className="sticky bottom-0 z-10 shrink-0 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}