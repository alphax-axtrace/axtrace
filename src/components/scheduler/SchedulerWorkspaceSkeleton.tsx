"use client";

/* ======================================================================
   src/components/scheduler/SchedulerWorkspaceSkeleton.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Enterprise loading shell for Scheduler Workspace.

   This component renders a layout-aligned skeleton that mirrors the
   actual scheduler workspace structure so loading feels stable and
   intentional rather than generic.

   DESIGN
   ----------------------------------------------------------------------
   - mirrors real scheduler workspace hierarchy
   - preserves board-first mental model during loading
   - reduces layout jump between loading and loaded states
   - keeps visual hierarchy calm and premium

   SAFE
   ----------------------------------------------------------------------
   - no business logic
   - no API logic
   - no scheduler state dependency
   - presentation only

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-06
   - REDESIGN: align skeleton with current scheduler workspace layout
   - ADD: board-like header, worker rail, day headers, and slot-card placeholders
   - IMPROVE: loading structure to better match enterprise SaaS usability
   ====================================================================== */

import React from "react";

function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function SkeletonBlock(props: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800/80",
        props.className
      )}
    />
  );
}

function SkeletonMetricCard() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/85 px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-950/40">
      <SkeletonBlock className="h-3 w-20" />
      <SkeletonBlock className="mt-3 h-7 w-14 rounded-lg" />
      <SkeletonBlock className="mt-2 h-3 w-24" />
    </div>
  );
}

function SkeletonIconButton() {
  return <SkeletonBlock className="h-8 w-8 rounded-xl" />;
}

function SkeletonPill(props: { width?: string }) {
  return <SkeletonBlock className={cn("h-8 rounded-xl", props.width || "w-24")} />;
}

function SkeletonSearchBar() {
  return <SkeletonBlock className="h-10 w-full rounded-xl" />;
}

function SkeletonStatusBanner() {
  return (
    <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 px-3 py-2.5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <SkeletonBlock className="h-3 w-44 bg-emerald-200/80 dark:bg-emerald-900/50" />
        </div>
        <SkeletonBlock className="h-7 w-20 rounded-full bg-emerald-200/80 dark:bg-emerald-900/50" />
      </div>
    </div>
  );
}

function SkeletonProgressRow(props: { tone?: "emerald" | "amber" | "slate" }) {
  const tone =
    props.tone === "amber"
      ? "bg-amber-500"
      : props.tone === "slate"
      ? "bg-slate-400 dark:bg-slate-600"
      : "bg-emerald-500";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <SkeletonBlock className="h-3 w-28" />
        <SkeletonBlock className="h-3 w-10" />
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className={cn("relative h-full rounded-full", tone)} style={{ width: "58%" }}>
          <div className="absolute inset-y-0 -left-2/3 w-2/3 animate-[shimmer_1.2s_linear_infinite] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
        </div>
      </div>
    </div>
  );
}

function SkeletonToolbar() {
  return (
    <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/20">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <SkeletonIconButton />
              <SkeletonBlock className="h-8 w-[170px] rounded-xl" />
              <SkeletonIconButton />
              <SkeletonPill width="w-24" />
              <SkeletonPill width="w-28" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <SkeletonBlock className="h-3 w-44" />
            <SkeletonBlock className="h-3 w-36" />
          </div>
        </div>

        <div className="w-full max-w-md">
          <SkeletonSearchBar />
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <SkeletonStatusBanner />
        <SkeletonProgressRow tone="emerald" />
      </div>
    </div>
  );
}

function SkeletonOpenShiftCard() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3 shadow-sm dark:border-slate-800 dark:bg-slate-950/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="mt-2 h-3 w-32" />
          <SkeletonBlock className="mt-2 h-3 w-24" />
        </div>
        <SkeletonBlock className="h-6 w-16 rounded-full" />
      </div>

      <div className="mt-4">
        <SkeletonBlock className="h-9 w-24 rounded-xl" />
      </div>
    </div>
  );
}

function SkeletonOpenShiftsPanel() {
  return (
    <div className="flex h-full min-h-0 flex-col border border-slate-200 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-950/30">
      <div className="mb-2">
        <SkeletonBlock className="h-4 w-24" />
      </div>

      <div className="space-y-3">
        <SkeletonOpenShiftCard />
        <SkeletonOpenShiftCard />
        <SkeletonOpenShiftCard />
      </div>
    </div>
  );
}

function SkeletonWorkerCell() {
  return (
    <div className="sticky left-0 z-20 border-b border-r border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
      <SkeletonBlock className="h-4 w-28" />
      <SkeletonBlock className="mt-2 h-3 w-20" />

      <div className="mt-3 flex items-center gap-2">
        <SkeletonBlock className="h-5 w-20 rounded-full" />
        <SkeletonBlock className="h-6 w-20 rounded-full" />
      </div>
    </div>
  );
}

function SkeletonDayHeader(props: { today?: boolean; focused?: boolean }) {
  return (
    <div
      className={cn(
        "sticky top-0 z-30 border-r border-b-2 border-slate-200 px-3 py-3 text-center shadow-sm backdrop-blur-sm dark:border-slate-800",
        props.today
          ? "bg-blue-50/80 dark:bg-blue-950/20"
          : props.focused
          ? "bg-amber-50 dark:bg-amber-950/15"
          : "bg-white/95 dark:bg-slate-950/95"
      )}
    >
      <SkeletonBlock className="mx-auto h-4 w-10" />
      <SkeletonBlock className="mx-auto mt-2 h-3 w-12" />
      <SkeletonBlock className="mx-auto mt-2 h-5 w-12 rounded-full" />
    </div>
  );
}

function SkeletonSlotCard(props: {
  tone?: "idle" | "pending" | "accepted" | "rejected" | "no_response";
}) {
  const tone =
    props.tone === "pending"
      ? "border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/15"
      : props.tone === "accepted"
      ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/40 dark:bg-emerald-950/20"
      : props.tone === "rejected"
      ? "border-red-200 bg-red-50/70 dark:border-red-900/40 dark:bg-red-950/20"
      : props.tone === "no_response"
      ? "border-orange-200 bg-orange-50/70 dark:border-orange-900/40 dark:bg-orange-950/20"
      : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-950/90";

  const accent =
    props.tone === "pending"
      ? "bg-amber-400 dark:bg-amber-500"
      : props.tone === "accepted"
      ? "bg-emerald-500 dark:bg-emerald-500"
      : props.tone === "rejected"
      ? "bg-red-500 dark:bg-red-500"
      : props.tone === "no_response"
      ? "bg-orange-500 dark:bg-orange-500"
      : "bg-blue-500 dark:bg-blue-500";

  const progress =
    props.tone === "pending"
      ? "bg-amber-400 dark:bg-amber-500"
      : props.tone === "accepted"
      ? "bg-emerald-400 dark:bg-emerald-500"
      : props.tone === "rejected"
      ? "bg-red-400 dark:bg-red-500"
      : props.tone === "no_response"
      ? "bg-orange-400 dark:bg-orange-500"
      : "bg-blue-400 dark:bg-blue-500";

  return (
    <div
      className={cn(
        "group relative w-full overflow-hidden rounded-2xl border px-3 py-3 shadow-[0_4px_14px_rgba(15,23,42,0.06)]",
        tone
      )}
    >
      <div className={cn("absolute bottom-0 left-0 top-0 w-1", accent)} />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-4 w-20" />
            <SkeletonBlock className="h-5 w-16 rounded-full" />
          </div>

          <div className="mt-2 flex items-center gap-2">
            <SkeletonBlock className="h-3 w-8" />
            <SkeletonBlock className="h-3 w-24" />
          </div>
        </div>

        <div className="flex items-center gap-1">
          <SkeletonBlock className="h-8 w-8 rounded-full" />
          <SkeletonBlock className="h-7 w-7 rounded-xl" />
        </div>
      </div>

      <SkeletonBlock className="mt-2 h-3 w-32" />

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800">
        <div className={cn("h-full rounded-full", progress)} style={{ width: "46%" }} />
      </div>
    </div>
  );
}

function SkeletonAddShiftButton() {
  return <SkeletonBlock className="h-6 w-16 rounded-full" />;
}

function SkeletonEmptyCell(props: { highlighted?: boolean }) {
  return (
    <div
      className={cn(
        "h-full rounded-xl border border-dashed px-3 py-2",
        props.highlighted
          ? "border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/10"
          : "border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/10"
      )}
    >
      <div className="flex h-full min-h-[72px] items-center justify-center">
        <SkeletonBlock className="h-3 w-14" />
      </div>
    </div>
  );
}

function SkeletonBoardCell(props: {
  hasCards?: boolean;
  highlighted?: boolean;
  tone?: "idle" | "pending" | "accepted" | "rejected" | "no_response";
}) {
  return (
    <div
      className={cn(
        "relative min-h-[58px] border-r border-b border-slate-200 bg-white/90 p-1.5 transition-colors dark:border-slate-800 dark:bg-slate-950/90",
        props.highlighted ? "bg-amber-50/40 dark:bg-amber-950/10" : ""
      )}
    >
      {props.hasCards ? (
        <div>
          <div className="mb-1 flex justify-end">
            <SkeletonAddShiftButton />
          </div>

          <div className="flex flex-col gap-1.5">
            <SkeletonSlotCard tone={props.tone} />
          </div>
        </div>
      ) : (
        <SkeletonEmptyCell highlighted={props.highlighted} />
      )}
    </div>
  );
}

function SkeletonBoardGrid() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const rowConfigs = [
    [true, false, true, false, true, false, false],
    [false, true, false, false, true, false, false],
    [true, true, false, false, false, false, false],
    [false, false, true, false, false, true, false],
    [true, false, false, true, false, false, false],
    [false, false, false, false, true, false, true],
  ] as const;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="flex-1 min-h-0 overflow-auto scroll-smooth">
        <div
          className="grid min-w-[1180px] bg-slate-50/30 dark:bg-slate-900/10"
          style={{
            gridTemplateColumns: `240px repeat(${days.length}, minmax(140px, 1fr))`,
          }}
        >
          <div className="sticky left-0 top-0 z-40 border-r border-b border-slate-200 bg-white px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-950">
            <SkeletonBlock className="h-3 w-14" />
          </div>

          {days.map((day, index) => (
            <SkeletonDayHeader
              key={day}
              today={index === 1}
              focused={index === 3}
            />
          ))}

          {rowConfigs.map((config, rowIndex) => (
            <React.Fragment key={rowIndex}>
              <SkeletonWorkerCell />

              {config.map((hasCards, colIndex) => (
                <SkeletonBoardCell
                  key={`${rowIndex}-${colIndex}`}
                  hasCards={hasCards}
                  highlighted={colIndex === 3}
                  tone={
                    rowIndex === 0 && colIndex === 0
                      ? "idle"
                      : rowIndex === 0 && colIndex === 2
                      ? "pending"
                      : rowIndex === 1 && colIndex === 4
                      ? "accepted"
                      : rowIndex === 2 && colIndex === 1
                      ? "rejected"
                      : rowIndex === 3 && colIndex === 2
                      ? "no_response"
                      : "idle"
                  }
                />
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-3 w-36" />
          <SkeletonBlock className="h-8 w-16 rounded-lg" />
        </div>

        <div className="flex items-center gap-1.5">
          <SkeletonBlock className="h-8 w-14 rounded-lg" />
          <SkeletonBlock className="h-8 w-8 rounded-lg" />
          <SkeletonBlock className="h-8 w-8 rounded-lg" />
          <SkeletonBlock className="h-8 w-8 rounded-lg" />
          <SkeletonBlock className="h-8 w-14 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

function SkeletonMobileBoardCard() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/30">
      <div className="flex items-start justify-between gap-3">
        <div>
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="mt-2 h-3 w-16" />
        </div>
        <SkeletonBlock className="h-8 w-8 rounded-full" />
      </div>

      <SkeletonBlock className="mt-4 h-3 w-28" />
      <SkeletonBlock className="mt-2 h-3 w-20" />
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800">
        <div className="h-full w-[42%] rounded-full bg-blue-400 dark:bg-blue-500" />
      </div>
    </div>
  );
}

function SkeletonMobileContent() {
  return (
    <div className="h-full min-h-0 overflow-auto lg:hidden">
      <div className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 pb-3 pt-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="inline-flex w-full rounded-full bg-slate-100 p-1 dark:bg-slate-900/70">
          {["Board", "Open Shifts", "Insights", "Config"].map((label, index) => (
            <div
              key={label}
              className={cn(
                "flex-1 rounded-full px-2 py-2",
                index === 0 && "bg-slate-900 dark:bg-slate-100"
              )}
            >
              <div
                className={cn(
                  "mx-auto h-3 rounded",
                  index === 0
                    ? "w-12 bg-white/90 dark:bg-slate-900/90"
                    : "w-16 bg-slate-300 dark:bg-slate-700"
                )}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-3">
          <SkeletonMetricCard />
          <SkeletonMetricCard />
          <SkeletonMetricCard />
          <SkeletonMetricCard />
        </div>

        <SkeletonToolbar />

        <SkeletonMobileBoardCard />
        <SkeletonMobileBoardCard />
        <SkeletonMobileBoardCard />
      </div>
    </div>
  );
}

export default function SchedulerWorkspaceSkeleton() {
  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pt-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SkeletonMetricCard />
          <SkeletonMetricCard />
          <SkeletonMetricCard />
          <SkeletonMetricCard />
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <SkeletonMobileContent />

        <div className="hidden h-full min-h-0 gap-4 p-4 lg:flex">
          <section className="flex min-w-0 flex-1 flex-col gap-3 overflow-hidden">
            <SkeletonToolbar />
            <SkeletonBoardGrid />
          </section>

          <section
            className="min-h-0 overflow-hidden rounded-2xl"
            style={{ width: "420px" }}
            aria-label="Open Shifts Panel Skeleton"
          >
            <SkeletonOpenShiftsPanel />
          </section>
        </div>
      </div>
    </div>
  );
}