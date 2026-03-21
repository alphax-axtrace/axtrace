"use client";

/* ======================================================================
   src/components/scheduler/SchedulerWorkspaceSkeleton.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Loading / empty-data visual shell for Scheduler Workspace.

   This component renders the fixed Scheduler Calendar UI frame before
   workspace data is available, so users see the product structure first
   and data fills in afterward.

   Design intent:
   - avoid blank or text-only empty states
   - preserve Calendar-first workspace feel
   - match desktop/mobile Scheduler layout closely
   - remain data-free and presentation-only

   SAFE
   ----------------------------------------------------------------------
   - no business logic
   - no API logic
   - no scheduler state dependency
   - no engine coupling
   ====================================================================== */

import React from "react";

function SkeletonBlock(props: {
  className?: string;
}) {
  return (
    <div
      className={[
        "animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800/80",
        props.className || "",
      ].join(" ")}
    />
  );
}

function SkeletonMetricCard() {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/40 px-4 py-3">
      <SkeletonBlock className="h-3 w-24" />
      <SkeletonBlock className="mt-3 h-8 w-20" />
      <SkeletonBlock className="mt-2 h-3 w-28" />
    </div>
  );
}

function SkeletonConfigPanel() {
  return (
    <div className="h-full min-h-0 overflow-auto p-3">
      <div className="space-y-4">
        <div>
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="mt-3 h-10 w-full rounded-xl" />
          <SkeletonBlock className="mt-2 h-10 w-full rounded-xl" />
        </div>

        <div>
          <SkeletonBlock className="h-4 w-20" />
          <div className="mt-3 space-y-2">
            <SkeletonBlock className="h-10 w-full rounded-xl" />
            <SkeletonBlock className="h-10 w-full rounded-xl" />
            <SkeletonBlock className="h-10 w-full rounded-xl" />
            <SkeletonBlock className="h-10 w-full rounded-xl" />
          </div>
        </div>

        <div>
          <SkeletonBlock className="h-4 w-24" />
          <div className="mt-3 space-y-2">
            <SkeletonBlock className="h-9 w-full rounded-lg" />
            <SkeletonBlock className="h-9 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SkeletonWeeklyBoard() {
  const dayHeaders = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const rowCount = 6;

  return (
    <div className="p-3">
      <div className="flex items-center justify-between gap-3 mb-3">
        <SkeletonBlock className="h-5 w-32" />
        <SkeletonBlock className="h-9 w-40 rounded-lg" />
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="grid grid-cols-[180px_repeat(7,minmax(120px,1fr))] border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/30">
          <div className="px-3 py-3">
            <SkeletonBlock className="h-4 w-20" />
          </div>

          {dayHeaders.map((day) => (
            <div
              key={day}
              className="px-3 py-3 border-l border-slate-200 dark:border-slate-800"
            >
              <SkeletonBlock className="h-4 w-12" />
            </div>
          ))}
        </div>

        {Array.from({ length: rowCount }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="grid grid-cols-[180px_repeat(7,minmax(120px,1fr))] border-b border-slate-200 dark:border-slate-800 last:border-b-0"
          >
            <div className="px-3 py-4">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="mt-2 h-3 w-16" />
            </div>

            {dayHeaders.map((day) => (
              <div
                key={`${rowIndex}-${day}`}
                className="min-h-[84px] px-2 py-2 border-l border-slate-200 dark:border-slate-800"
              >
                <SkeletonBlock className="h-16 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function SkeletonOpenShiftsPanel() {
  return (
    <div className="p-3">
      <SkeletonBlock className="h-5 w-24 mb-3" />

      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/30 p-3"
          >
            <SkeletonBlock className="h-4 w-20" />
            <SkeletonBlock className="mt-2 h-4 w-40" />
            <SkeletonBlock className="mt-2 h-3 w-28" />
            <SkeletonBlock className="mt-3 h-8 w-24 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

function SkeletonMobileContent() {
  return (
    <div className="lg:hidden h-full min-h-0 overflow-auto">
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-slate-950/95 px-4 pb-2 backdrop-blur">
        <div className="inline-flex w-full rounded-full bg-slate-100 p-1 dark:bg-slate-900/70">
          {["Board", "Open Shifts", "Insights", "Config"].map((label, index) => (
            <div
              key={label}
              className={[
                "flex-1 rounded-full py-2 px-2",
                index === 0
                  ? "bg-slate-900 dark:bg-slate-100"
                  : "",
              ].join(" ")}
            >
              <div
                className={[
                  "mx-auto h-3 rounded",
                  index === 0
                    ? "bg-white/90 dark:bg-slate-900/90 w-12"
                    : "bg-slate-300 dark:bg-slate-700 w-16",
                ].join(" ")}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4">
        <SkeletonBlock className="h-11 w-full rounded-xl" />

        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/40 p-4"
          >
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="mt-3 h-3 w-20" />
            <SkeletonBlock className="mt-3 h-16 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SchedulerWorkspaceSkeleton() {
  return (
    <div className="h-full flex flex-col">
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

        <div className="hidden lg:flex h-full min-h-0 p-4 gap-4">
          <section
            className="min-h-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden"
            style={{ width: "320px" }}
            aria-label="Schedule Config Panel Skeleton"
          >
            <SkeletonConfigPanel />
          </section>

          <section className="flex-1 min-w-0 min-h-0 overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40">
            <SkeletonWeeklyBoard />
          </section>

          <section
            className="min-h-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden"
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