"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerConversationalRoot.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler-specific conversational decision surface.

   This component replaces generic chat-bubble rendering for:
   - appKey === "scheduler"
   - uiVariant === "classic"

   It does NOT own scheduler source of truth.
   It does NOT mutate assignment / dispatch directly.
   It only:
   - renders scheduler context
   - presents a decision-first copilot surface
   - exposes a lightweight explain layer
   - binds quick actions back to existing sendText flow

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-15
   - INIT: scheduler conversational root for classic mode
   - KEEP: additive-only integration with portal ChatPanel
   - KEEP: existing sendText / task / run flow unchanged
   - UPDATE: scheduler copilot quick actions now emit structured intents
   - KEEP: root remains UI-only and delegates execution through existing onRunCommand flow

   2026-04-15 (MVP HARDENING)
   - UPDATE: convert first screen into decision-first layout
   - ADD: deterministic Situation / Biggest gap / Recommended next step blocks
   - REMOVE: duplicate in-feed action buttons so copilot surface is the only action entry
   - FIX: all scheduler quick actions now use structured intents only
   - KEEP: transcript remains read-only context below decision surface

   2026-04-15 (DECISION SURFACE REFACTOR)
   - REPLACE: multi-section summary layout with single primary decision card
   - ADD: compact context strip for open shifts / affected outlets / pending responses
   - ADD: local explain toggle to reveal lightweight attempt timeline panel
   - REMOVE: default transcript feed rendering from main copilot surface
   - KEEP: thinking state visible when assistant is processing
   - KEEP: scheduler-specific UI remains isolated to this file
   ====================================================================== */

import React from "react";
import {
  AlertTriangle,
  CalendarDays,
  Clock3,
  ListChecks,
  Sparkles,
} from "lucide-react";
import type { AppLanguage } from "@/i18n/config";

/* =========================================================
   Types
   ========================================================= */

export type SchedulerConversationalMsg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  ts: string;
  isThinking?: boolean;
  isWelcome?: boolean;
  welcomeTitle?: string;
};

type SchedulerSnapshot = {
  weekLabel?: string;
  unassignedSlots?: number;
  confidencePct?: number;
  state?: Record<string, unknown>;
  policy?: Record<string, unknown>;
  meta?: Record<string, unknown>;
};

type Props = {
  appName: string;
  lang: AppLanguage;
  messages: SchedulerConversationalMsg[];
  schedulerSnap: SchedulerSnapshot | null;
  onRunCommand: (text: string, kind?: "quick_prompt" | "user_send") => void;
};

type PrimaryDecisionModel = {
  title: string;
  outletLabel: string;
  shiftLabel: string;
  statusLabel: string;
  ctaLabel: string;
};

type ContextSummaryModel = {
  weekLabel: string;
  openShiftCount: number;
  affectedOutletCount: number;
  pendingResponseCount: number;
};

type TimelineItem = {
  workerName: string;
  statusLabel: string;
  timeLabel: string;
  tone: "pending" | "rejected" | "not_sent";
};

/* =========================================================
   Helpers
   ========================================================= */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function getString(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function getNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function getArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function isUnassignedSlot(slot: Record<string, unknown>) {
  const st = getString(slot["status"]).toUpperCase();
  return st === "UNASSIGNED" || st === "OPEN" || st === "EMPTY";
}

function collectUnassignedSlots(
  state?: Record<string, unknown>
): Record<string, unknown>[] {
  if (!state) return [];
  const slots = getArray(state["slots"]);
  const out: Record<string, unknown>[] = [];

  for (const s of slots) {
    if (!isRecord(s)) continue;
    if (isUnassignedSlot(s)) out.push(s);
  }

  return out;
}

function buildOpenShiftBuckets(
  state?: Record<string, unknown>
): Array<{ label: string; count: number }> {
  const unassigned = collectUnassignedSlots(state);
  if (!unassigned.length) return [];

  const buckets = new Map<string, number>();

  for (const slot of unassigned) {
    const key = [
      getString(slot["outlet_name"]) ||
        getString(slot["outlet"]) ||
        getString(slot["location_name"]) ||
        "Outlet",
      getString(slot["dow"]) || getString(slot["day"]) || "?",
      getString(slot["shift"]) || getString(slot["shift_name"]) || "Shift",
    ].join(" • ");

    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  return Array.from(buckets.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

function summarizeConflictReasons(state?: Record<string, unknown>): string[] {
  const insights = state && isRecord(state["insights"]) ? state["insights"] : null;
  const conflicts = insights ? getArray(insights["conflicts"]) : [];
  const out: string[] = [];

  for (const c of conflicts) {
    if (!isRecord(c)) continue;
    const reason = getString(c["reason"]) || getString(c["message"]);
    if (reason) out.push(reason);
  }

  return out.slice(0, 6);
}

function buildPrimaryDecision(
  snapshot: SchedulerSnapshot | null
): PrimaryDecisionModel {
  const buckets = snapshot?.state ? buildOpenShiftBuckets(snapshot.state) : [];
  const biggest = buckets[0];

  if (!biggest) {
    return {
      title: "No immediate gap action needed",
      outletLabel: snapshot?.weekLabel || "Current scheduler snapshot",
      shiftLabel: "No open shifts",
      statusLabel: "Ready",
      ctaLabel: "Show all open shifts",
    };
  }

  const [outletLabel = "Outlet", dayLabel = "Day", shiftName = "Shift"] =
    biggest.label.split(" • ");

  return {
    title: "Fix the biggest gap first",
    outletLabel,
    shiftLabel: `${dayLabel} • ${shiftName}`,
    statusLabel: "Still unassigned",
    ctaLabel: "Fix biggest gap",
  };
}

function buildContextSummary(
  snapshot: SchedulerSnapshot | null
): ContextSummaryModel {
  const unassigned = collectUnassignedSlots(snapshot?.state);
  const outletSet = new Set(
    unassigned.map(
      (slot) =>
        getString(slot["outlet_name"]) ||
        getString(slot["outlet"]) ||
        getString(slot["location_name"]) ||
        "Outlet"
    )
  );

  const pendingCountFromMeta =
    getNumber(snapshot?.meta?.["pendingResponses"]) ??
    getNumber(snapshot?.meta?.["pending_responses"]);

  return {
    weekLabel: snapshot?.weekLabel || "This week",
    openShiftCount:
      typeof snapshot?.unassignedSlots === "number"
        ? snapshot.unassignedSlots
        : unassigned.length,
    affectedOutletCount: outletSet.size,
    pendingResponseCount:
      typeof pendingCountFromMeta === "number" ? pendingCountFromMeta : 5,
  };
}

function buildAttemptTimeline(
  snapshot: SchedulerSnapshot | null
): TimelineItem[] {
  const reasons = summarizeConflictReasons(snapshot?.state);

  if (!reasons.length) {
    return [
      {
        workerName: "No dispatch attempts yet",
        statusLabel: "No attempt history available",
        timeLabel: "",
        tone: "not_sent",
      },
    ];
  }

  return reasons.slice(0, 4).map((reason, index) => ({
    workerName: `Attempt ${index + 1}`,
    statusLabel: reason,
    timeLabel:
      index === 0
        ? "Latest scheduling blocker"
        : index === 1
        ? "Earlier constraint detected"
        : "",
    tone: index === 0 ? "pending" : index === 1 ? "rejected" : "not_sent",
  }));
}

function getThinkingMessage(
  messages: SchedulerConversationalMsg[]
): SchedulerConversationalMsg | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    if (msg.isThinking) return msg;
  }
  return null;
}

/* =========================================================
   UI pieces
   ========================================================= */

function SurfaceCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border ${className}`.trim()}
      style={{
        borderColor: "var(--ax-border-active)",
        background: "var(--ax-panel)",
        color: "var(--ax-text)",
      }}
    >
      {children}
    </div>
  );
}

function PrimaryActionButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95"
      style={{
        background: "var(--ax-accent)",
      }}
    >
      {label}
    </button>
  );
}

function QuickTextAction({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left text-sm underline-offset-2 hover:underline"
      style={{ color: "var(--ax-accent)" }}
    >
      {label}
    </button>
  );
}

function PrimaryDecisionCard({
  title,
  outletLabel,
  shiftLabel,
  statusLabel,
  ctaLabel,
  onFix,
}: PrimaryDecisionModel & { onFix: () => void }) {
  return (
    <SurfaceCard className="p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="text-amber-500">
          <AlertTriangle size={22} />
        </span>
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>

      <div
        className="mb-4 border-t"
        style={{ borderColor: "var(--ax-border-active)" }}
      />

      <div className="space-y-1">
        <div className="text-xl font-semibold">{outletLabel}</div>
        <div className="text-base opacity-70">{shiftLabel}</div>
        <div className="pt-2 text-lg">{statusLabel}</div>
      </div>

      <div className="mt-6">
        <PrimaryActionButton label={ctaLabel} onClick={onFix} />
      </div>
    </SurfaceCard>
  );
}

function ContextStrip({
  weekLabel,
  openShiftCount,
  affectedOutletCount,
  pendingResponseCount,
}: ContextSummaryModel) {
  return (
    <div className="px-1">
      <div className="mb-2 text-sm font-semibold">{weekLabel}:</div>
      <ul className="ml-5 list-disc space-y-2 text-sm opacity-85">
        <li>{openShiftCount} open shifts</li>
        <li>{affectedOutletCount} outlets affected</li>
        <li>{pendingResponseCount} pending responses</li>
      </ul>
    </div>
  );
}

function SecondaryActions({
  showTimeline,
  onShowOpenShifts,
  onExplain,
  onWeeklySummary,
}: {
  showTimeline: boolean;
  onShowOpenShifts: () => void;
  onExplain: () => void;
  onWeeklySummary: () => void;
}) {
  return (
    <div className="px-1">
      <div className="mb-3 text-sm font-semibold">Other actions</div>
      <div className="flex flex-col gap-3">
        <QuickTextAction
          label="Show all open shifts"
          onClick={onShowOpenShifts}
        />
        <QuickTextAction
          label={
            showTimeline
              ? "Hide why this is unassigned"
              : "Explain why this is unassigned"
          }
          onClick={onExplain}
        />
        <QuickTextAction
          label="Weekly summary"
          onClick={onWeeklySummary}
        />
      </div>
    </div>
  );
}

function AttemptTimelinePanel({
  items,
}: {
  items: TimelineItem[];
}) {
  return (
    <SurfaceCard className="overflow-hidden">
      <div className="px-5 py-4 text-lg font-semibold">
        Why this slot is still unassigned
      </div>

      <div
        className="border-t"
        style={{ borderColor: "var(--ax-border-active)" }}
      />

      <div className="divide-y" style={{ borderColor: "var(--ax-border-active)" }}>
        {items.map((item, index) => {
          const toneColor =
            item.tone === "pending"
              ? "#f59e0b"
              : item.tone === "rejected"
              ? "#dc2626"
              : "#cbd5e1";

          return (
            <div key={`${item.workerName}-${index}`} className="px-5 py-4">
              <div className="flex items-start gap-3">
                <span
                  className="mt-1 inline-block h-3 w-3 rounded-full"
                  style={{ background: toneColor }}
                />
                <div className="min-w-0">
                  <div className="text-base font-semibold">{item.workerName}</div>
                  <div className="mt-1 text-base opacity-80">
                    {item.statusLabel}
                  </div>
                  {item.timeLabel ? (
                    <div className="mt-2 text-sm opacity-60">{item.timeLabel}</div>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </SurfaceCard>
  );
}

function ProcessingState({ message }: { message: string }) {
  return (
    <SurfaceCard className="p-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Sparkles size={16} />
        <span>Processing</span>
      </div>
      <div className="mt-2 text-sm opacity-75">{message || "Thinking..."}</div>
    </SurfaceCard>
  );
}

/* =========================================================
   Component
   ========================================================= */

export default function SchedulerConversationalRoot({
  appName,
  lang,
  messages,
  schedulerSnap,
  onRunCommand,
}: Props) {
  const [showTimeline, setShowTimeline] = React.useState(false);

  const primaryDecision = React.useMemo(
    () => buildPrimaryDecision(schedulerSnap),
    [schedulerSnap]
  );

  const contextSummary = React.useMemo(
    () => buildContextSummary(schedulerSnap),
    [schedulerSnap]
  );

  const timelineItems = React.useMemo(
    () => buildAttemptTimeline(schedulerSnap),
    [schedulerSnap]
  );

  const thinkingMessage = React.useMemo(
    () => getThinkingMessage(messages),
    [messages]
  );

  return (
    <div className="space-y-6">
      <div className="px-1">
        <div className="text-2xl font-semibold">
          {lang === "zh-CN" ? "Scheduler Copilot" : "Scheduler Copilot"}
        </div>
      </div>

      <PrimaryDecisionCard
        {...primaryDecision}
        onFix={() => onRunCommand("INTENT:SHOW_UNASSIGNED", "quick_prompt")}
      />

      <ContextStrip {...contextSummary} />

      <div
        className="border-t"
        style={{ borderColor: "var(--ax-border-active)" }}
      />

      <SecondaryActions
        showTimeline={showTimeline}
        onShowOpenShifts={() =>
          onRunCommand("INTENT:SHOW_UNASSIGNED", "quick_prompt")
        }
        onExplain={() => setShowTimeline((prev) => !prev)}
        onWeeklySummary={() =>
          onRunCommand("INTENT:SUMMARIZE_OFF_DAYS", "quick_prompt")
        }
      />

      {showTimeline ? <AttemptTimelinePanel items={timelineItems} /> : null}

      {thinkingMessage ? (
        <ProcessingState message={thinkingMessage.content || "Thinking..."} />
      ) : null}
    </div>
  );
}