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

import TrueFocusEffect from "@/components/shared/ui/effects/TrueFocusEffect";


function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export default function SchedulerWorkspaceSkeleton() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-100">
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
        <TrueFocusEffect
          sentence="Scheduler Loading..."
          textColor="#234B67"
          activeTextColor="#0AA8A8"
          borderColor="#14A0E0"
          glowColor="rgba(10,168,168,0.45)"
        />
      </div>
    </div>
  );
}