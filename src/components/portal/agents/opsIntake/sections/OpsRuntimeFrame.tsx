// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsRuntimeFrame.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Shared operational runtime frame for Ops Intake workspace sections.
//
// Responsibilities:
// - provide a reusable three-panel runtime layout
// - standardize left / center / right rail sizing
// - standardize toolbar, action dock, borders, spacing, and internal scrolling
// - prevent each Ops workspace tab from inventing its own layout
// - support AI Review, Projection, Action Center, and Audit Replay sections
//
// Non-responsibilities:
// - no backend integration
// - no Twilio execution
// - no Dify execution
// - no persistence
// - no business logic
// - no data fetching
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - ADD: shared Ops Runtime Frame
// - ADD: left / center / right panel layout
// - ADD: optional runtime toolbar
// - ADD: optional bottom action dock
// - ADD: internal scroll-safe layout contract
// ==============================================================================

import type { ReactNode } from "react";

interface OpsRuntimeFrameProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;

  left: ReactNode;
  center: ReactNode;
  right: ReactNode;

  toolbar?: ReactNode;
  actionDock?: ReactNode;

  leftTitle?: string;
  centerTitle?: string;
  rightTitle?: string;

  leftWidthClassName?: string;
  rightWidthClassName?: string;

  className?: string;
}

export default function OpsRuntimeFrame({
  title,
  subtitle,
  eyebrow,
  left,
  center,
  right,
  toolbar,
  actionDock,
  leftTitle,
  centerTitle,
  rightTitle,
  leftWidthClassName = "w-[300px]",
  rightWidthClassName = "w-[380px]",
  className = "",
}: OpsRuntimeFrameProps) {
  return (
    <section
      className={[
        "flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm",
        className,
      ].join(" ")}
    >
      <div className="shrink-0 border-b border-[#e2e8f0] bg-white px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                {eyebrow}
              </p>
            ) : null}

            <h2 className="mt-1 truncate text-[15px] font-semibold text-[#0f172a]">
              {title}
            </h2>

            {subtitle ? (
              <p className="mt-1 max-w-3xl text-xs leading-5 text-[#64748b]">
                {subtitle}
              </p>
            ) : null}
          </div>

          {toolbar ? (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              {toolbar}
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] overflow-hidden">
        <RuntimePanel
          title={leftTitle}
          className={[
            leftWidthClassName,
            "border-r border-[#e2e8f0] bg-[#fbfdff]",
          ].join(" ")}
        >
          {left}
        </RuntimePanel>

        <RuntimePanel
          title={centerTitle}
          className="min-w-0 bg-white"
        >
          {center}
        </RuntimePanel>

        <RuntimePanel
          title={rightTitle}
          className={[
            rightWidthClassName,
            "border-l border-[#e2e8f0] bg-[#fbfdff]",
          ].join(" ")}
        >
          {right}
        </RuntimePanel>
      </div>

      {actionDock ? (
        <div className="shrink-0 border-t border-[#e2e8f0] bg-white px-4 py-3">
          {actionDock}
        </div>
      ) : null}
    </section>
  );
}

function RuntimePanel({
  title,
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className: string;
}) {
  return (
    <section className={["flex min-h-0 flex-col overflow-hidden", className].join(" ")}>
      {title ? (
        <div className="shrink-0 border-b border-[#e2e8f0] px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
            {title}
          </p>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-hidden">
        {children}
      </div>
    </section>
  );
}