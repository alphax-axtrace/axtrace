/* ======================================================================
   src/components/agents/scheduler/ui/SchedulerEnquiryPage.tsx
   --------------------------------------------------------------
   CHANGELOG (2026-03-05 +08:00)
   - ✅ Removed ALL `any`
   - ✅ Strict union type for enquiry answers
   - ✅ Safe JSON rendering
   - ✅ Keeps AxTrace convention: mode=operation opens execution UI
   ====================================================================== */

"use client";

import React, { useMemo, useState } from "react";

import { hydrateSchedulerWeek } from "../demo/hydrdateSchedulerWeek";
import { contract_requirements } from "../demo/schedulerDemoData";
import { generateJobSlots } from "../engine/generateJobSlots";
import { assignSchedulerV1 } from "../engine/assignSchedulerV1";

import type { DayOfWeek, SchedulerInsights } from "../types";

type OffDaysRow = { id: string; off: DayOfWeek[] };

type Answer =
  | { type: "gaps"; gaps: SchedulerInsights["gaps"] }
  | { type: "offdays"; ft: OffDaysRow[] }
  | { type: "summary"; insights: SchedulerInsights };

export default function SchedulerEnquiryPage() {
  const [q, setQ] = useState<string>("");
  const [answer, setAnswer] = useState<Answer | null>(null);

  function runEnquiry() {
    // Demo enquiry = run scheduler quickly and summarize
    const s = hydrateSchedulerWeek();

    const slots = generateJobSlots({
      weekStart: s.week.week_start,
      outlets: s.outlets,
      requirements: contract_requirements,
    });

    const res = assignSchedulerV1({
      weekLabel: s.week.label,
      weekStart: s.week.week_start,
      outlets: s.outlets,
      workers: s.workers,
      slots,
      policy: s.policy,
    });

    // “NLP enquiry” mock
    const text = q.toLowerCase();

    if (text.includes("gap") || text.includes("unassigned")) {
      setAnswer({ type: "gaps", gaps: res.insights.gaps });
      return;
    }

    if (text.includes("off") || text.includes("leave")) {
      const ft: OffDaysRow[] = s.workers
        .filter((w) => w.type === "FULL_TIME")
        .map((w) => ({
          id: w.id,
          off: w.ft_off_days ?? [],
        }));

      setAnswer({ type: "offdays", ft });
      return;
    }

    setAnswer({ type: "summary", insights: res.insights });
  }

  const operationUrl = useMemo(() => {
    if (typeof window === "undefined") return "/?mode=operation";
    const u = new URL(window.location.href);
    u.searchParams.set("mode", "operation");
    return u.pathname + "?" + u.searchParams.toString();
  }, []);

  return (
    <div className="p-4 max-w-[980px] mx-auto">
      <div className="text-xl font-semibold">Scheduler Agent — Enquiry</div>
      <div className="text-sm text-slate-500 mt-1">
        Ask about manpower gaps, conflicts, off-days, or fairness. Then open
        Operation mode to execute.
      </div>

      <div className="mt-4 flex gap-2">
        <input
          className="flex-1 rounded-lg border px-3 py-3 text-sm bg-transparent"
          placeholder='Try: "Show unassigned shifts next week"'
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <button
          className="rounded-lg bg-slate-900 text-white px-4"
          onClick={runEnquiry}
        >
          Ask
        </button>

        <a className="rounded-lg border px-4 flex items-center" href={operationUrl}>
          Open Operation
        </a>
      </div>

      <div className="mt-6">
        {!answer ? (
          <div className="text-sm text-slate-500">No enquiry yet.</div>
        ) : (
          <pre className="rounded-xl border p-3 text-xs overflow-auto bg-white dark:bg-slate-950">
            {JSON.stringify(answer, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}