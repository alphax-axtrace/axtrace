"use client";

/* ======================================================================
   src/components/scheduler/SchedulerWorkspaceView.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Workspace renderer for Scheduler Agent (Operational mode).

   - ✅ Mobile: tabbed UX (Board / Gaps / Insights / Config)
   - ✅ Desktop (lg+): workspace UI
       Left:   SchedulerConfigPanel
       Center: SchedulerWeeklyBoard
       Right:  Weekly Insights (temporarily hidden in current step)

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-06
   - ✅ FIX: Render intended Workspace layout (3-pane) on desktop (lg+)
   - ✅ Keep existing mobile tab UX (no regression)
   - ✅ Adds stable right rail (Insights) + left rail (Config) always visible on desktop
   - ✅ No `any`, strict typing preserved
   - ✅ Keeps WorkerPicker flow intact

   2026-03-07
   - ✅ FIX: Auto Assign sim works locally (no POST required)
       • Calls autoAssignDemo() but merges ONLY the supported fields back into
         the real SchedulerState from ./types (prevents TS mismatch).
       • Avoids reading state.meta (not part of SchedulerState type).
       • Header now uses safe derived values: week label + confidence from outputJson.meta
         + unassigned computed from state.slots.
       • Shows a dismissible summary banner after Auto Assign.
   - ✅ No `any`, strict typing preserved

   2026-03-08
   - ✅ WOW: Desktop rails are now collapsible to give Weekly Schedule more space
       • Left Config rail: collapsible (320px → 56px)
       • Right Insights rail: collapsible (360px → 40px)
       • Focus mode: hides both rails for full-width schedule
       • Rails animate smoothly (transition-all)
       • Mobile tab UX unchanged
   - ✅ No `any`, strict typing preserved

   2026-03-09
   - ✅ WOW + Ease-of-use: Worker assignment no longer requires scrolling
       • Desktop: WorkerPicker opens in a right-side Drawer (overlay) anchored to workflow
       • Board stays visible; assign fast without scrolling up/down
       • Drawer keeps context: selected slot + outlet + time (safe, best-effort)
       • Adds "Next Unassigned" action to speed bulk assignment
       • Mobile: keeps existing inline WorkerPicker (tab flow unchanged)
   - ✅ No `any`, strict typing preserved
   - ✅ ADD: Publish Schedule action
       • Sends current state/policy/meta to /api/scheduler/publish
       • Shows success / failure banner
       • Keeps demo UX intact (no DB dependency yet)
   - ✅ ADD: Send Notifications action
       • Uses notificationCandidates returned by publish API
       • Calls /api/scheduler/send-notifications
       • Shows queued success / failure banner

   2026-03-10
   - ✅ FIX: pass policy + slots into WorkerPicker so manual assignment eligibility matches scheduler engine
   - ✅ FIX: Auto Assign now uses assignSchedulerV1 for both demo and real workspace state
   - ✅ REMOVE: real workspace dependency on autoAssignDemo field mapping
   - ✅ ADD: desktop workspace center now uses MVP weekly board shell
   - ✅ ADD: board-first desktop schedule view with worker rows and day columns
   - ✅ KEEP: mobile ScheduleBoardMobile flow unchanged for MVP safety
   - ✅ KEEP: config rail, insights rail, publish, and notification actions unchanged
   - ✅ ADD: desktop weekly board now supports click-to-reassign interaction
   - ✅ ADD: WorkerPicker can now open directly from assigned board cards
   - ✅ ADD: desktop weekly board now supports same-day drag-and-drop move / swap
   - ✅ FIX: pass onBoardMoveOrSwap handler from workspace into desktop weekly board
   - ✅ UPDATE: temporarily hide desktop Weekly Insights panel so center scheduler workspace can expand
   - ✅ UPDATE: move desktop Open Shifts rendering into right-side workspace panel
   - ✅ KEEP: drag/drop + manual assignment behavior preserved by portal-based render
   - ✅ FIX: restore right-side rail collapse behavior for Open Shifts panel
   - ✅ ADD: right rail toggle button with 360px → 40px collapse behavior

   2026-03-11
   - ✅ FIX: initial workspace state now resets all incoming slots to UNASSIGNED
   - ✅ FIX: default board starts empty and Open Shifts shows all slots until Auto Assign is clicked
   - ✅ FIX: publish request now sends tenantId for MVP real-tenant flow
   - ✅ ADD: safe tenant resolution from prop first, then URL query fallback
   - ✅ FIX: preserve backend-restored ASSIGNED slots when workspace loads
   - ✅ FIX: no longer force-reset incoming slots to UNASSIGNED on mount
   - ✅ ADD: sync local workspace state when outputJson changes after rerun / reload
   - ✅ FIX: Auto Assign now fills only UNASSIGNED slots
   - ✅ KEEP: existing ASSIGNED slots are preserved during auto assignment
   - ✅ FIX: manual assignments and published-restored assignments are no longer overwritten by Auto Assign
   - ✅ ADD: pass tenantId into SchedulerConfigPanel
   - ✅ ADD: lock tenant display in config panel when tenant exists in prop or URL context
   - ✅ ADD: workspace-owned filter state for Worker Type, Zone, Outlet, and Status
   - ✅ ADD: workspace-derived filter options passed into SchedulerConfigPanel
   - ✅ UPDATE: SchedulerConfigPanel now renders filter UI from parent state
   - ✅ UPDATE: SchedulerWeeklyBoard now receives filter values via props
   - ✅ KEEP: existing desktop header actions unchanged
   - ✅ KEEP: drag/drop, Open Shifts, WorkerPicker, publish, and auto assign behavior unchanged
   - ✅ FIX: keep Open Shifts portal target mounted when right rail collapses
   - ✅ FIX: prevent portal content loss after collapsing and reopening right rail
   - ✅ UPDATE: simplify left config rail inner wrapper to fit new section-card config panel
   - ✅ KEEP: existing workspace layout and actions unchanged
   - ✅ FIX: right Open Shifts rail now keeps a single stable portal target DOM across collapse/expand
   - ✅ FIX: collapse behavior now changes width/visibility only and no longer swaps portal target branches
   - ✅ KEEP: desktop Open Shifts rendering contract unchanged for SchedulerWeeklyBoard portal usage
   - ✅ ADD: workspace-owned date range state for SchedulerConfigPanel picker
   - ✅ ADD: optional parent-controlled date range props for Admin ↔ Workspace sync
   - ✅ FIX: Focus mode no longer unmounts the Open Shifts portal target DOM
   - ✅ REMOVE: duplicate board header week label on desktop center panel
   - ✅ ADD: workspace-owned highlighted day state for Open Shifts → Weekly Board focus linkage
   - ✅ ADD: open shift Assign action now expands right rail and highlights matching board day
   - ✅ FIX: clear highlighted day when drawer closes or assignment completes
   - ✅ ADD: workspace-owned focusedSlotId state for inline board add-slot eligibility
   - ✅ ADD: keep focusedSlotId synced with open-shift selection and bulk-next flow
   - ✅ UPDATE: pass focusedSlotId into SchedulerWeeklyBoard for future inline "+" actions

   2026-03-12
   - ✅ UPDATE: improve Send Notifications feedback banner
    • distinguish Twilio WhatsApp vs mock notifications
    • show sent / queued / failed counts
   - ✅ UPDATE: extend SendNotificationsResponse typing for real WhatsApp delivery
   - ✅ ADD: integrate SchedulerToastProvider into workspace shell
   - ✅ ADD: trigger toast notifications for auto assign, publish, and send notifications
   - ✅ KEEP: existing header banners temporarily for safe staged migration
   - ✅ UPDATE: convert auto assign / publish / notification toasts to single-line banner messages
   - ✅ UPDATE: remove multi-line toast metadata usage for compact overlay feedback
   - ✅ UPDATE: align toast wording with original workspace success / status banners
   - ✅ UPDATE: improve Auto Assign toast message to show total assigned slots instead of delta assignments

   2026-03-13
   - ✅ REMOVE: legacy header banners for auto assign / publish / notification feedback
   - ✅ UPDATE: workspace action feedback now uses toast overlay only
   - ✅ ADD: local workspace audit trail state for inspector activity feed
   - ✅ ADD: append audit entries for auto assign / publish / notifications
   - ✅ UPDATE: pass audit items into SchedulerInspectorPanel

   2026-03-17
   - ✅ ADD: pre-publish validation step before schedule publish (MVP safety layer)
       • runs runPrePublishCheck() only when Publish is clicked
       • detects unassigned slots, over-assigned workers, and missing mobile numbers
       • shows warning toast and audit entry before publish
       • keeps publish non-blocking for MVP (user can proceed)
   - ✅ UPDATE: send notifications now includes tenantId for tenant-aware delivery
       • ensures correct tenant context for notification API
       • aligns confirm step with publish flow
   - ✅ UPDATE: improve notification feedback in workspace
       • surfaces skipped workers (missing mobile mapping) via toast
       • adds audit trail entries for skipped notification cases
   - ✅ KEEP: existing publish, auto assign, and board interactions unchanged
   - ✅ ADD: feature-flagged pre-publish blocking mode
       • blocks publish when critical issues exist (e.g. unassigned slots)
       • controlled by NEXT_PUBLIC_ENABLE_PRE_PUBLISH_BLOCK
       • keeps default behavior non-blocking for MVP safety
   - ✅ ADD: publish gate UX (pre-check driven button state)
       • pre-compute pre-publish issues on workspace state change
       • disable Publish button when blocking issues exist (feature-flagged)
       • show blocking reason via button tooltip
       • improves UX by surfacing issues before user clicks Publish

   2026-03-18
   - ✅ UPDATE: Auto Assign now calls /api/scheduler/run with mode="auto_assign"
   - ✅ REMOVE: legacy dependency on /api/scheduler/auto-assign request / response contract
   - ✅ UPDATE: workspace now consumes output_json from unified scheduler run route
   - ✅ KEEP: existing toast feedback, audit trail, and workflow progression unchanged
   - ✅ ADD: Auto Assign button loading / disabled state

   2026-03-25
   - ✅ UPDATE: assigned worker display label now prefers workerDisplayLabel / worker_display_label / planning_label
   - ✅ KEEP: board move/swap and manual assignment logic unchanged

   2026-03-27
   - ✅ UPDATE: i18n patch for SchedulerWorkspaceView
   - ✅ REPLACE: hardcoded visible UI strings with t("scheduler.*") keys
   - ✅ KEEP: no workflow logic change

   2026-03-29
   - ✅ ADD: demo story query wiring in workspace view
   - ✅ ADD: auto story mode with query-first override
   - ✅ ADD: story-driven KPI labels, values, narrative strip, and visual emphasis
   - ✅ ADD: subtle premium demo switcher in workspace only
   - ✅ KEEP: no scheduler workflow, API, or board logic change
   - ✅ WOW: mobile cleanup for WeChat mini mode
   - ✅ REMOVE: duplicated heavy mobile KPI dashboard feel
   - ✅ ADD: compact mobile summary strip with direct focus on coverage + action
   - ✅ KEEP: desktop workflow, board, filters, and scheduler behavior unchanged
   ====================================================================== */

import {
  SchedulerMiniDetailSheet,
  type SchedulerMiniDetailData,
} from "./ui/SchedulerMiniDetailSheet";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ArrowDownCircle,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  Send,
} from "lucide-react";
import type { SchedulerPolicy, SchedulerState, JobSlot } from "./types";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";
import type { ManualVsAutoValidationResult } from "./application/validateManualVsAutoAssignment";
import { resolveSchedulerDemoStory } from "./demo/resolveSchedulerDemoStory";
import SchedulerDemoStorySwitcher from "./demo/SchedulerDemoStorySwitcher";

import ScheduleBoardMobile from "./ui/SchedulerBoardMobile";
import SchedulerWeeklyBoard from "./ui/SchedulerWeeklyBoard";
import SchedulerInspectorPanel, {
  type SchedulerAuditItem,
} from "./ui/SchedulerInspectorPanel";
import SchedulerConfigPanel from "./ui/SchedulerConfigPanel";
import WorkerPicker from "./ui/WorkerPicker";
import {
  SchedulerToastProvider,
  useSchedulerToast,
} from "./ui/SchedulerToastProvider";
import SchedulerOpenShiftsContent, {
  type OpenShiftGroup,
  type AggregatedOpenShiftCard,
} from "./ui/SchedulerOpenShiftsContent";
import { runPrePublishCheck } from "@/lib/scheduler/prePublishCheck";
import { getOpenShiftPriority } from "./ui/openShiftPriority";
import SchedulerDrawer from "./ui/SchedulerDrawer";
import { SchedulerMiniWeekPickerSheet } from "./ui/SchedulerMiniWeekPickerSheet";

type Tab = "board" | "gaps" | "insights" | "config";
type FilterStatus = "all" | "assigned" | "open";
type WorkflowStep = "generate" | "fix" | "publish" | "confirm";

type TranslateFn = (key: string) => string;

type DemoPresentation = {
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  coverageLabel: string;
  coverageHint: string;
  openShiftLabel: string;
  openShiftHint: string;
  attentionLabel: string;
  attentionHint: string;
  confidenceLabel: string;
  confidenceHint: string;
};

type DemoKpiValues = {
  coverageValue: string;
  openShiftValue: string;
  attentionValue: string;
  confidenceValue: string;
};

type DemoAccentClasses = {
  heroShell: string;
  heroBadge: string;
  actionBadge: string;
  cardRing: string;
};

function getWorkflowStepMeta(
  step: WorkflowStep,
  t: TranslateFn
): {
  label: string;
  className: string;
} {
  switch (step) {
    case "generate":
      return {
        label: t("scheduler.workflow.generate"),
        className:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200",
      };
    case "fix":
      return {
        label: t("scheduler.workflow.fix"),
        className:
          "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200",
      };
    case "publish":
      return {
        label: t("scheduler.workflow.publish"),
        className:
          "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200",
      };
    case "confirm":
      return {
        label: t("scheduler.workflow.confirm"),
        className:
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200",
      };
    default:
      return {
        label: t("scheduler.workflow.generate"),
        className:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200",
      };
  }
}

type NotificationCandidate = {
  slotId: string;
  workerId: string;
  workerLabel: string;
  weekLabel: string;
  outlet: string;
  shift: string;
  day: string;
  start?: string;
  end?: string;
  timeLabel?: string;
};

type PublishResponse = {
  ok: boolean;
  published: boolean;
  tenantId?: string | null;
  weekLabel?: string;
  summary?: {
    totalSlots: number;
    assignedSlots: number;
    unassignedSlots: number;
  };
  notificationCandidates?: NotificationCandidate[];
  reason?: string;
};

type SchedulerRunResponse = {
  ok: boolean;
  tenant_id?: string;
  schedule_date?: string;
  week_label?: string;
  output_json?: SchedulerDemoOutputJson;
  reason?: string;
};

type WhatsAppPreviewItem = {
  slot_id: string;
  worker_id: string;
  worker_name?: string;
  worker_phone?: string;
  restaurant_id?: string;
  restaurant_name?: string;
  date?: string;
  shift?: string;
  source_pk?: string;
  source_sk?: string;
  skip_reason?: string;
};

type WhatsAppDispatchPreviewResponse = {
  ok: boolean;
  mode: "preview";
  tenant_id?: string;
  start_date?: string;
  end_date?: string;
  total_assignments: number;
  ready_to_send: number;
  skipped: number;
  preview_items: WhatsAppPreviewItem[];
  skipped_items: WhatsAppPreviewItem[];
  error?: string;
};

function getString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function getNum(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function getStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

function getWorkerType(worker: SchedulerState["workers"][number]): string {
  const record = worker as unknown as Record<string, unknown>;
  return getString(record["worker_type"]) ?? getString(record["type"]) ?? "";
}

function getWorkerZones(worker: SchedulerState["workers"][number]): string[] {
  const record = worker as unknown as Record<string, unknown>;

  const preferredLocations = getStringArray(record["preferred_locations"]);
  if (preferredLocations.length > 0) return preferredLocations;

  const zones = getStringArray(record["zones"]);
  if (zones.length > 0) return zones;

  const zone = getStringArray(record["zone"]);
  if (zone.length > 0) return zone;

  return [];
}

function getOutletLabel(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  return (
    getString(record["outlet_name"]) ??
    getString(record["outlet"]) ??
    getString(record["outlet_id"]) ??
    "Outlet"
  );
}

function getOutletZoneBySlot(
  slot: JobSlot,
  outlets: SchedulerState["outlets"]
): string {
  const record = slot as unknown as Record<string, unknown>;
  const slotOutletId = getString(record["outlet_id"]) ?? "";
  const slotOutletName =
    getString(record["outlet_name"]) ?? getString(record["outlet"]) ?? "";

  const outlet =
    outlets.find((o) => {
      const outletRecord = o as unknown as Record<string, unknown>;
      const outletId = getString(outletRecord["id"]) ?? "";
      const outletName = getString(outletRecord["name"]) ?? "";
      return (
        (slotOutletId && outletId === slotOutletId) ||
        (slotOutletName && outletName === slotOutletName)
      );
    }) ?? null;

  if (!outlet) return "";

  const outletRecord = outlet as unknown as Record<string, unknown>;
  return (
    getString(outletRecord["zone"]) ??
    getString(outletRecord["location"]) ??
    ""
  );
}

function countUnassignedSlots(state: SchedulerState): number {
  let n = 0;
  for (const s of state.slots) {
    const st = String(
      (s as unknown as Record<string, unknown>)["status"] ?? ""
    ).toUpperCase();
    if (!st || st === "UNASSIGNED" || st === "OPEN" || st === "EMPTY") n++;
  }
  return n;
}

function isSlotUnassigned(s: JobSlot): boolean {
  const st = String(
    (s as unknown as Record<string, unknown>)["status"] ?? ""
  ).toUpperCase();
  return !st || st === "UNASSIGNED" || st === "OPEN" || st === "EMPTY";
}

function getSlotDayKey(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  return String(record["dow"] ?? record["day"] ?? record["weekday"] ?? "");
}

function formatDayLabel(value: unknown): string {
  if (typeof value === "number") {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return days[value] ?? "";
  }

  if (typeof value === "string") {
    const normalized = value.trim();
    if (!normalized) return "";

    const upper = normalized.toUpperCase();
    const map: Record<string, string> = {
      MON: "Mon",
      MONDAY: "Mon",
      TUE: "Tue",
      TUESDAY: "Tue",
      WED: "Wed",
      WEDNESDAY: "Wed",
      THU: "Thu",
      THURSDAY: "Thu",
      FRI: "Fri",
      FRIDAY: "Fri",
      SAT: "Sat",
      SATURDAY: "Sat",
      SUN: "Sun",
      SUNDAY: "Sun",
    };

    return map[upper] ?? normalized;
  }

  return "";
}

function formatSlotTimeLabel(slot: JobSlot): string {
  const r = slot as unknown as Record<string, unknown>;
  const start = getString(r["start"]) ?? getString(r["start_time"]) ?? "";
  const end = getString(r["end"]) ?? getString(r["end_time"]) ?? "";

  if (start && end) return `${start} - ${end}`;
  if (start) return start;

  return getString(r["shift"]) ?? "Shift";
}

function parseHourMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hh = Number(match[1]);
  const mm = Number(match[2]);

  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
}

function getSlotStartValue(slot: JobSlot): string {
  const r = slot as unknown as Record<string, unknown>;
  return getString(r["start"]) ?? getString(r["start_time"]) ?? "";
}

function compareOpenShiftSlotsForNavigation(a: JobSlot, b: JobSlot): number {
  const dayA = formatDayLabel(
    (a as unknown as Record<string, unknown>)["dow"] ??
      (a as unknown as Record<string, unknown>)["day"] ??
      (a as unknown as Record<string, unknown>)["weekday"] ??
      a.dow
  );

  const dayB = formatDayLabel(
    (b as unknown as Record<string, unknown>)["dow"] ??
      (b as unknown as Record<string, unknown>)["day"] ??
      (b as unknown as Record<string, unknown>)["weekday"] ??
      b.dow
  );

  const dayOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayIndexA = dayOrder.indexOf(dayA);
  const dayIndexB = dayOrder.indexOf(dayB);

  if (dayIndexA !== dayIndexB) {
    return dayIndexA - dayIndexB;
  }

  const timeCompare = getSlotStartValue(a).localeCompare(getSlotStartValue(b));
  if (timeCompare !== 0) {
    return timeCompare;
  }

  const outletCompare = getOutletLabel(a).localeCompare(getOutletLabel(b));
  if (outletCompare !== 0) {
    return outletCompare;
  }

  return a.id.localeCompare(b.id);
}

function buildOrderedOpenSlots(slots: JobSlot[]): JobSlot[] {
  return slots
    .filter((slot) => isSlotUnassigned(slot))
    .slice()
    .sort(compareOpenShiftSlotsForNavigation);
}

function getSlotDurationHours(slot: JobSlot): number {
  const r = slot as unknown as Record<string, unknown>;
  const start = getString(r["start"]) ?? getString(r["start_time"]) ?? "";
  const end = getString(r["end"]) ?? getString(r["end_time"]) ?? "";

  const startMin = parseHourMinutes(start);
  const endMin = parseHourMinutes(end);

  if (startMin === null || endMin === null) return 0;
  if (endMin <= startMin) return 0;

  return (endMin - startMin) / 60;
}

function buildOpenShiftAggregateKey(slot: JobSlot): string {
  return [
    String((slot as unknown as Record<string, unknown>)["dow"] ?? slot.dow),
    getOutletLabel(slot),
    getString((slot as unknown as Record<string, unknown>)["start"]) ??
      getString((slot as unknown as Record<string, unknown>)["start_time"]) ??
      "",
    getString((slot as unknown as Record<string, unknown>)["end"]) ??
      getString((slot as unknown as Record<string, unknown>)["end_time"]) ??
      "",
    getString((slot as unknown as Record<string, unknown>)["shift"]) ?? "",
  ].join("||");
}

function firstUnassignedSlotId(state: SchedulerState): string | null {
  const orderedOpenSlots = buildOrderedOpenSlots(state.slots);
  return orderedOpenSlots[0]?.id ?? null;
}

function nextUnassignedSlotId(
  state: SchedulerState,
  afterId: string
): string | null {
  const orderedOpenSlots = buildOrderedOpenSlots(state.slots);
  const idx = orderedOpenSlots.findIndex((s) => s.id === afterId);

  if (idx === -1) {
    return orderedOpenSlots[0]?.id ?? null;
  }

  if (idx + 1 < orderedOpenSlots.length) {
    return orderedOpenSlots[idx + 1].id;
  }

  return null;
}

function nextUnassignedSlotIdFromSlots(
  slots: JobSlot[],
  afterId: string
): string | null {
  const orderedOpenSlots = buildOrderedOpenSlots(slots);
  const idx = orderedOpenSlots.findIndex((s) => s.id === afterId);

  if (idx === -1) {
    return orderedOpenSlots[0]?.id ?? null;
  }

  if (idx + 1 < orderedOpenSlots.length) {
    return orderedOpenSlots[idx + 1].id;
  }

  return null;
}

function buildAssignedSlots(
  prev: SchedulerState,
  slotId: string,
  workerId: string | null
): JobSlot[] {
  return prev.slots.map((s) => {
    if (s.id !== slotId) return s;

    const assignedWorker =
      workerId !== null
        ? prev.workers.find((w) => w.id === workerId) ?? null
        : null;

    return {
      ...s,
      status: workerId ? ("ASSIGNED" as const) : ("UNASSIGNED" as const),
      assigned_worker_id: workerId ?? undefined,
      assigned_worker_label: assignedWorker
        ? `${assignedWorker.id} — ${assignedWorker.name}`
        : undefined,
    };
  });
}

function buildAutoAssignSummary(args: {
  assignedBefore: number;
  assignedAfter: number;
  remainingUnassigned: number;
}): string {
  const { assignedBefore, assignedAfter, remainingUnassigned } = args;
  const newlyAssigned = Math.max(0, assignedAfter - assignedBefore);

  return [
    "✅ **Auto Assign completed**",
    `- Assigned: **${newlyAssigned}**`,
    `- Remaining unassigned: **${remainingUnassigned}**`,
  ].join("\n");
}

function buildInitialWorkspaceState(
  outputJson: SchedulerDemoOutputJson
): SchedulerState {
  const safeState = outputJson.state ?? ({} as SchedulerState);
  const safeSlots = Array.isArray(safeState.slots) ? safeState.slots : [];

  const normalizedSlots: JobSlot[] = safeSlots.map((slot) => ({
    ...slot,
    flags: Array.isArray(slot.flags) ? slot.flags : [],
  }));

  return {
    ...safeState,
    workers: Array.isArray(safeState.workers) ? safeState.workers : [],
    outlets: Array.isArray(safeState.outlets) ? safeState.outlets : [],
    assignedHoursByWorker: safeState.assignedHoursByWorker ?? {},
    insights: safeState.insights ?? null,
    week: safeState.week ?? {
      label: outputJson.meta?.weekLabel ?? "Schedule Week",
      week_start: "",
    },
    slots: normalizedSlots,
  };
}

function resolveTenantIdFromUrl(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const params = new URLSearchParams(window.location.search);
  return (params.get("tenant") || "").trim().toLowerCase();
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function fromIsoDate(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  next.setHours(0, 0, 0, 0);
  return next;
}

function resolveInitialDateRange(args: {
  outputJson: SchedulerDemoOutputJson;
  startDate?: string;
  endDate?: string;
}): { start: string; end: string } {
  const propStart = (args.startDate || "").trim();
  const propEnd = (args.endDate || "").trim();

  if (propStart && propEnd) {
    return propStart <= propEnd
      ? { start: propStart, end: propEnd }
      : { start: propEnd, end: propStart };
  }

  const safeWeek = args.outputJson.state?.week;
  const weekStart =
    safeWeek?.week_start ||
    (safeWeek as { start_date?: string } | undefined)?.start_date ||
    "";
  const startDate = fromIsoDate(weekStart);

  if (startDate) {
    return {
      start: toIsoDate(startDate),
      end: toIsoDate(addDays(startDate, 6)),
    };
  }

  return {
    start: propStart,
    end: propEnd || propStart,
  };
}

function formatAuditTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function buildAuditId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${randomPart}`;
}

function countAssignedSlots(state: SchedulerState): number {
  let count = 0;

  for (const slot of state.slots) {
    const status = String(
      (slot as unknown as Record<string, unknown>)["status"] ?? ""
    ).toUpperCase();

    if (status === "ASSIGNED") {
      count += 1;
    }
  }

  return count;
}

function getCoveragePct(assigned: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((assigned / total) * 100);
}

function getMetricTone(
  value: number,
  thresholds: { good: number; warn: number },
  inverse = false
): string {
  if (!inverse) {
    if (value >= thresholds.good) return "green";
    if (value >= thresholds.warn) return "amber";
    return "red";
  }

  if (value <= thresholds.good) return "green";
  if (value <= thresholds.warn) return "amber";
  return "red";
}

function riskCardClass(tone: string): string {
  const base =
    "rounded-2xl border px-4 py-3 bg-white/80 dark:bg-slate-950/40 transition-all duration-300";

  switch (tone) {
    case "green":
      return `${base} border-green-200 dark:border-green-900/40`;
    case "amber":
      return `${base} border-amber-200 dark:border-amber-900/40`;
    case "red":
      return `${base} border-red-200 dark:border-red-900/40`;
    case "blue":
    default:
      return `${base} border-slate-200 dark:border-slate-800`;
  }
}

function riskValueClass(tone: string): string {
  switch (tone) {
    case "green":
      return "text-green-700 dark:text-green-300";
    case "amber":
      return "text-amber-700 dark:text-amber-300";
    case "red":
      return "text-red-700 dark:text-red-300";
    case "blue":
    default:
      return "text-slate-900 dark:text-slate-100";
  }
}

function getToneBadgeClass(tone: string): string {
  switch (tone) {
    case "green":
      return "border-green-200 bg-green-100 text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-200";
    case "amber":
      return "border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200";
    case "red":
      return "border-red-200 bg-red-100 text-red-800 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200";
    case "blue":
    default:
      return "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";
  }
}

function getToneSoftPanelClass(tone: string): string {
  switch (tone) {
    case "green":
      return "border-green-200/80 bg-green-50/70 dark:border-green-900/40 dark:bg-green-950/10";
    case "amber":
      return "border-amber-200/80 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/10";
    case "red":
      return "border-red-200/80 bg-red-50/70 dark:border-red-900/40 dark:bg-red-950/10";
    case "blue":
    default:
      return "border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40";
  }
}

function getToneProgressFillClass(tone: string): string {
  switch (tone) {
    case "green":
      return "bg-green-500";
    case "amber":
      return "bg-amber-500";
    case "red":
      return "bg-red-500";
    case "blue":
    default:
      return "bg-slate-500";
  }
}

function getWeekLabelSafe(
  outputJson: SchedulerDemoOutputJson,
  state: SchedulerState
): string {
  return (
    state.week?.label ??
    outputJson.state.week?.label ??
    outputJson.meta?.weekLabel ??
    "Schedule Week"
  );
}

function getConfidencePctSafe(
  outputJson: SchedulerDemoOutputJson,
  state: SchedulerState
): number | null {
  const insightConfidence = getNum(state.insights?.confidence);

  if (insightConfidence !== null) {
    return Math.round(insightConfidence * 100);
  }

  return getNum(outputJson.meta?.confidencePct);
}

function formatSkipReason(reason: string | undefined): string {
  switch ((reason || "").trim().toLowerCase()) {
    case "missing_phone":
      return "Missing phone number";
    case "already_dispatched":
      return "Already dispatched";
    default:
      return reason || "Skipped";
  }
}

function buildSafePolicy(
  policy: Partial<SchedulerPolicy> | null | undefined
): SchedulerPolicy {
  return {
    min_rest_hours_between_shifts:
      policy?.min_rest_hours_between_shifts ?? 10,
    max_consecutive_days: policy?.max_consecutive_days ?? 6,
    enforce_trained_outlet: policy?.enforce_trained_outlet ?? true,
    enforce_banned_outlet: policy?.enforce_banned_outlet ?? true,
    enforce_halal_rule: policy?.enforce_halal_rule ?? false,
    enforce_student_cap: policy?.enforce_student_cap ?? true,
    fairness_weight: policy?.fairness_weight ?? 0.5,
    distance_weight: policy?.distance_weight ?? 0.3,
    discipline_weight: policy?.discipline_weight ?? 0.2,
  };
}

function getDemoAccentClasses(story: string): DemoAccentClasses {
  if (story === "dispatch") {
    return {
      heroShell:
        "border-amber-200/80 bg-gradient-to-r from-amber-50 via-white to-white dark:border-amber-900/40 dark:from-amber-950/20 dark:via-slate-950 dark:to-slate-950",
      heroBadge:
        "border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200",
      actionBadge:
        "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200",
      cardRing: "hover:ring-2 hover:ring-amber-200/60 dark:hover:ring-amber-900/30",
    };
  }

  if (story === "fulfillment") {
    return {
      heroShell:
        "border-emerald-200/80 bg-gradient-to-r from-emerald-50 via-white to-white dark:border-emerald-900/40 dark:from-emerald-950/20 dark:via-slate-950 dark:to-slate-950",
      heroBadge:
        "border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-200",
      actionBadge:
        "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200",
      cardRing:
        "hover:ring-2 hover:ring-emerald-200/60 dark:hover:ring-emerald-900/30",
    };
  }

  if (story === "coverage") {
    return {
      heroShell:
        "border-blue-200/80 bg-gradient-to-r from-blue-50 via-white to-white dark:border-blue-900/40 dark:from-blue-950/20 dark:via-slate-950 dark:to-slate-950",
      heroBadge:
        "border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200",
      actionBadge:
        "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200",
      cardRing: "hover:ring-2 hover:ring-blue-200/60 dark:hover:ring-blue-900/30",
    };
  }

  return {
    heroShell:
      "border-slate-200/80 bg-gradient-to-r from-slate-50 via-white to-white dark:border-slate-800 dark:from-slate-900/60 dark:via-slate-950 dark:to-slate-950",
    heroBadge:
      "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
    actionBadge:
      "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300",
      cardRing: "hover:ring-2 hover:ring-slate-200/60 dark:hover:ring-slate-800/60",
  };
}

const workspaceIconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30";
const workspacePrimaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[0.98]";
const workspaceSecondaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900/30 active:scale-[0.98]";
const workspaceSuccessButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700 active:scale-[0.98]";
const workspaceDisabledButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 px-3 text-sm font-semibold text-slate-400 dark:text-slate-500 cursor-not-allowed";

const workspaceRailShellClass =
  "min-h-0 h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden transition-all duration-200 ease-out";

const workspaceRailBodyClass =
  "h-full min-h-0 overflow-y-auto overflow-x-hidden";

function SchedulerWorkspaceViewContent(props: {
  outputJson: SchedulerDemoOutputJson;
  tenantId?: string;
  onRerun?: () => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
}) {
  const {
    outputJson,
    tenantId: tenantIdProp,
    onRerun,
    startDate: startDateProp,
    endDate: endDateProp,
    onDateRangeChange,
  } = props;

  const { t } = useI18n();
  const toast = useSchedulerToast();
  const searchParams = useSearchParams();
  const ENABLE_PRE_PUBLISH_BLOCK =
    process.env.NEXT_PUBLIC_ENABLE_PRE_PUBLISH_BLOCK === "true";

  const [tab, setTab] = useState<Tab>("gaps");
  const [state, setState] = useState<SchedulerState>(() =>
    buildInitialWorkspaceState(outputJson)
  );
  const [scheduleStartDate, setScheduleStartDate] = useState<string>(() => {
    return resolveInitialDateRange({
      outputJson,
      startDate: startDateProp,
      endDate: endDateProp,
    }).start;
  });
  const [scheduleEndDate, setScheduleEndDate] = useState<string>(() => {
    return resolveInitialDateRange({
      outputJson,
      startDate: startDateProp,
      endDate: endDateProp,
    }).end;
  });

  const [policy, setPolicy] = useState<SchedulerPolicy>(() =>
    buildSafePolicy(outputJson.policy)
  );
  const [lastAutoSummary, setLastAutoSummary] = useState<string>("");
  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);
  const [focusedSlotId, setFocusedSlotId] = useState<string | null>(null);
  const [highlightedDayKey, setHighlightedDayKey] = useState<string | null>(
    null
  );
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(true);
  const [rightCollapsed, setRightCollapsed] = useState<boolean>(true);
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [autoAssignLoading, setAutoAssignLoading] = useState<boolean>(false);
  const [publishLoading, setPublishLoading] = useState<boolean>(false);
  const [rerunLoading, setRerunLoading] = useState<boolean>(false);
  const [publishMessage, setPublishMessage] = useState<string>("");
  const [publishError, setPublishError] = useState<string>("");
  const [notificationCandidates, setNotificationCandidates] = useState<
    NotificationCandidate[]
  >([]);
  const [sendLoading, setSendLoading] = useState<boolean>(false);
  const [sendMessage, setSendMessage] = useState<string>("");
  const [sendError, setSendError] = useState<string>("");
  const [showConfirmStage, setShowConfirmStage] = useState(false);
  const [showNotifyConfirmModal, setShowNotifyConfirmModal] =
    useState<boolean>(false);
  const [auditItems, setAuditItems] = useState<SchedulerAuditItem[]>([]);
  const [boardWorkerSearch, setBoardWorkerSearch] = useState<string>("");
  const [selectedWorkerType, setSelectedWorkerType] = useState<string>("all");
  const [selectedZone, setSelectedZone] = useState<string>("all");
  const [selectedOutlet, setSelectedOutlet] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<FilterStatus>("all");
  const [workflowStep, setWorkflowStep] =
    useState<WorkflowStep>("generate");
  const [workflowDirty, setWorkflowDirty] = useState<boolean>(false);
  const [notifyPreviewLoading, setNotifyPreviewLoading] = useState(false);
  const [notifyPreviewResult, setNotifyPreviewResult] =
    useState<WhatsAppDispatchPreviewResponse | null>(null);
  const [miniDetailOpen, setMiniDetailOpen] = useState(false);
  const [miniDetail, setMiniDetail] =
    useState<SchedulerMiniDetailData | null>(null);
  const [miniWeekPickerOpen, setMiniWeekPickerOpen] = useState(false);

  async function handleOpenNotifyPreview(): Promise<void> {
    if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
      toast.error({
        title: t("scheduler.workspace.notify.missingTenantOrDate"),
      });
      return;
    }

    try {
      setNotifyPreviewLoading(true);
      setNotifyPreviewResult(null);

      const resp = await fetch("/api/messaging/dispatch/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantId,
          start_date: scheduleStartDate,
          end_date: scheduleEndDate,
          mode: "preview",
        }),
      });

      const json = (await resp.json()) as WhatsAppDispatchPreviewResponse;

      if (!resp.ok || !json.ok) {
        throw new Error(
          json.error || t("scheduler.workspace.notify.previewFailed")
        );
      }

      setNotifyPreviewResult(json);
      setShowNotifyConfirmModal(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : t("scheduler.workspace.notify.previewFailed");

      toast.error({
        title: t("scheduler.workspace.notify.previewFailed"),
        description: message,
      });
    } finally {
      setNotifyPreviewLoading(false);
    }
  }

  useEffect(() => {
    setState(buildInitialWorkspaceState(outputJson));
    setPolicy(buildSafePolicy(outputJson.policy));
    setLastAutoSummary("");
    setPublishMessage("");
    setPublishError("");
    setNotificationCandidates([]);
    setSendMessage("");
    setSendError("");
    setShowConfirmStage(false);
    setShowNotifyConfirmModal(false);
    setNotifyPreviewResult(null);
    setNotifyPreviewLoading(false);
    setPickerSlotId(null);
    setFocusedSlotId(null);
    setHighlightedDayKey(null);
    setAuditItems([]);
    setWorkflowStep("generate");
    setWorkflowDirty(false);
    setBoardWorkerSearch("");
    setAutoAssignLoading(false);

    const nextRange = resolveInitialDateRange({
      outputJson,
      startDate: startDateProp,
      endDate: endDateProp,
    });

    setScheduleStartDate(nextRange.start);
    setScheduleEndDate(nextRange.end);
  }, [outputJson, startDateProp, endDateProp]);

  useEffect(() => {
    function handleOpenMiniWeekPicker() {
      setMiniWeekPickerOpen(true);
    }

    window.addEventListener(
      "ax:scheduler-mini-open-week-picker",
      handleOpenMiniWeekPicker as EventListener
    );

    return () => {
      window.removeEventListener(
        "ax:scheduler-mini-open-week-picker",
        handleOpenMiniWeekPicker as EventListener
      );
    };
  }, []);

  const prePublishIssues = useMemo(() => {
    return runPrePublishCheck({
      slots: state.slots,
      workers: state.workers,
    });
  }, [state.slots, state.workers]);

  const blockingIssues = prePublishIssues.filter(
    (i) => i.severity === "blocking"
  );
  const hasBlocking = blockingIssues.length > 0;

  const tenantId = useMemo(() => {
    return (
      tenantIdProp?.trim().toLowerCase() || resolveTenantIdFromUrl() || ""
    ).trim();
  }, [tenantIdProp]);

  const demoStoryResolution = useMemo(() => {
    return resolveSchedulerDemoStory(searchParams);
  }, [searchParams]);

  const demoStoryFromQuery = demoStoryResolution.story;
  const demoStorySource = demoStoryResolution.source;

  const isDemoMode = useMemo(() => {
    if (tenantId === "demo") {
      return true;
    }

    if (typeof window === "undefined") {
      return false;
    }

    const host = window.location.hostname.toLowerCase();
    return host === "demo.axtrace.ai" || host === "staging-demo.axtrace.ai";
  }, [tenantId]);

  const tenantLocked = Boolean(tenantId);

  const headerActionsTarget =
    typeof document !== "undefined"
      ? document.getElementById("scheduler-workspace-header-actions")
      : null;

  const slot = useMemo(() => {
    if (!pickerSlotId) return null;
    return state.slots.find((s) => s.id === pickerSlotId) ?? null;
  }, [pickerSlotId, state.slots]);

  const openSlots = useMemo(() => {
    return state.slots.filter((s) => isSlotUnassigned(s));
  }, [state.slots]);

  const urgentOpenShiftCount = useMemo(() => {
    return openSlots.filter((slot) => {
      const priority = getOpenShiftPriority({
        dayKey: getSlotDayKey(slot),
        assignedCount: 0,
        openCount: 1,
      });

      return priority === "urgent";
    }).length;
  }, [openSlots]);

  const MOBILE_OPEN_SHIFT_LIMIT = 300;

  const limitedMobileOpenSlots = useMemo(() => {
    return openSlots.slice(0, MOBILE_OPEN_SHIFT_LIMIT);
  }, [openSlots]);

  const mobileOpenShiftGroups = useMemo<OpenShiftGroup[]>(() => {
    if (tab !== "gaps") return [];

    const groupsMap = new Map<
      string,
      Map<
        string,
        {
          dayKey: string;
          dayLabel: string;
          outletLabel: string;
          shiftLabel: string;
          timeLabel: string;
          slots: JobSlot[];
        }
      >
    >();

    for (const openSlot of limitedMobileOpenSlots) {
      const record = openSlot as unknown as Record<string, unknown>;
      const dayKey = String(record["dow"] ?? openSlot.dow ?? "");
      const dayLabel = formatDayLabel(
        record["dow"] ?? record["day"] ?? record["weekday"] ?? openSlot.dow
      );
      const aggregateKey = buildOpenShiftAggregateKey(openSlot);

      const dayMap =
        groupsMap.get(dayKey) ??
        new Map<
          string,
          {
            dayKey: string;
            dayLabel: string;
            outletLabel: string;
            shiftLabel: string;
            timeLabel: string;
            slots: JobSlot[];
          }
        >();

      const existing = dayMap.get(aggregateKey) ?? {
        dayKey,
        dayLabel: dayLabel || dayKey,
        outletLabel: getOutletLabel(openSlot),
        shiftLabel: getString(record["shift"]) ?? t("scheduler.boardUI.shift"),
        timeLabel: formatSlotTimeLabel(openSlot),
        slots: [] as JobSlot[],
      };

      existing.slots.push(openSlot);
      dayMap.set(aggregateKey, existing);
      groupsMap.set(dayKey, dayMap);
    }

    const dayEntries = Array.from(groupsMap.entries()).sort(
      (a, b) => Number(a[0]) - Number(b[0])
    );

    return dayEntries.map(([dayKey, itemMap]) => {
      const groupedItems = Array.from(itemMap.values());

      const items: AggregatedOpenShiftCard[] = groupedItems.map((value) => ({
        aggregateKey: buildOpenShiftAggregateKey(value.slots[0]),
        dayKey: value.dayKey,
        dayLabel: value.dayLabel,
        outletLabel: value.outletLabel,
        shiftLabel: value.shiftLabel,
        timeLabel: value.timeLabel,
        requiredCount: value.slots.length,
        assignedCount: 0,
        openCount: value.slots.length,
        representativeOpenSlot: value.slots[0],
        priority: getOpenShiftPriority({
          dayKey: value.dayKey,
          assignedCount: 0,
          openCount: value.slots.length,
        }),
      }));

      items.sort((a, b) => {
        const timeCompare = a.timeLabel.localeCompare(b.timeLabel);
        if (timeCompare !== 0) return timeCompare;
        return a.outletLabel.localeCompare(b.outletLabel);
      });

      return {
        dayKey,
        dayLabel: items[0]?.dayLabel || dayKey,
        items,
      };
    });
  }, [limitedMobileOpenSlots, tab, t]);

  const workerTypeOptions = useMemo(() => {
    const values = Array.from(
      new Set(
        state.workers
          .map((worker) => getWorkerType(worker))
          .filter((value) => value.trim().length > 0)
      )
    );
    values.sort((a, b) => a.localeCompare(b));
    return values;
  }, [state.workers]);

  const zoneOptions = useMemo(() => {
    const zoneSet = new Set<string>();

    for (const worker of state.workers) {
      for (const zone of getWorkerZones(worker)) {
        if (zone.trim()) zoneSet.add(zone);
      }
    }

    for (const slotItem of state.slots) {
      const zone = getOutletZoneBySlot(slotItem, state.outlets);
      if (zone.trim()) zoneSet.add(zone);
    }

    return Array.from(zoneSet).sort((a, b) => a.localeCompare(b));
  }, [state.outlets, state.slots, state.workers]);

  const outletOptions = useMemo(() => {
    const values = Array.from(
      new Set(
        state.slots
          .map((slotItem) => getOutletLabel(slotItem))
          .filter((value) => value.trim().length > 0)
      )
    );
    values.sort((a, b) => a.localeCompare(b));
    return values;
  }, [state.slots]);

  const appendAuditItem = useCallback(
    (item: { title: string; detail?: string }) => {
      const now = new Date();

      setAuditItems((prev) => [
        {
          id: buildAuditId("audit"),
          timeLabel: formatAuditTime(now),
          title: item.title,
          detail: item.detail,
        },
        ...prev,
      ]);
    },
    []
  );

  const markScheduleChanged = useCallback(
    (reason?: string) => {
      setWorkflowStep("fix");
      setWorkflowDirty(true);
      setShowNotifyConfirmModal(false);
      setNotifyPreviewResult(null);
      setNotifyPreviewLoading(false);

      if (reason) {
        appendAuditItem({
          title: t("scheduler.audit.scheduleUpdated"),
          detail: reason,
        });
      }
    },
    [appendAuditItem, t]
  );

  const onManualAssign = useCallback(
    (slotId: string, workerId: string | null) => {
      setState((prev) => ({
        ...prev,
        slots: buildAssignedSlots(prev, slotId, workerId),
      }));

      markScheduleChanged(
        workerId
          ? `${t("scheduler.audit.manualAssignmentUpdated")} • ${t("scheduler.boardUI.shift")}: ${slotId} • ${t("scheduler.boardUI.worker")}: ${workerId}`
          : `${t("scheduler.audit.manualUnassignmentUpdated")} • ${t("scheduler.boardUI.shift")}: ${slotId}`
      );
    },
    [markScheduleChanged, t]
  );

  const buildWorkerDisplayLabel = useCallback(
    (workerId: string, workers: SchedulerState["workers"]): string => {
      const worker = workers.find((w) => w.id === workerId);
      if (!worker) return workerId;

      const record = worker as unknown as Record<string, unknown>;

      const preferredDisplayLabel =
        getString(record["workerDisplayLabel"]) ??
        getString(record["worker_display_label"]) ??
        getString(record["planning_label"]);

      if (preferredDisplayLabel && preferredDisplayLabel.trim()) {
        return preferredDisplayLabel.trim();
      }

      return worker.name?.trim() ? `${worker.id} — ${worker.name}` : worker.id;
    },
    []
  );

  const onBoardMoveOrSwap = useCallback(
    (sourceSlotId: string, targetWorkerId: string, targetDayKey: string) => {
      setState((prev) => {
        const sourceSlot = prev.slots.find(
          (slotItem) => slotItem.id === sourceSlotId
        );
        if (!sourceSlot) return prev;

        const sourceDayKey = String(sourceSlot.dow);
        if (sourceDayKey !== String(targetDayKey)) {
          return prev;
        }

        const sourceWorkerId = String(sourceSlot.assigned_worker_id ?? "");
        if (!sourceWorkerId) return prev;

        if (sourceWorkerId === targetWorkerId) {
          return prev;
        }

        const targetSlot =
          prev.slots.find(
            (slotItem) =>
              slotItem.id !== sourceSlotId &&
              slotItem.status === "ASSIGNED" &&
              String(slotItem.dow) === String(targetDayKey) &&
              String(slotItem.assigned_worker_id ?? "") === targetWorkerId
          ) ?? null;

        const nextSlots: JobSlot[] = prev.slots.map((slotItem) => {
          if (slotItem.id === sourceSlotId) {
            return {
              ...slotItem,
              status: "ASSIGNED" as const,
              assigned_worker_id: targetWorkerId,
              assigned_worker_label: buildWorkerDisplayLabel(
                targetWorkerId,
                prev.workers
              ),
            };
          }

          if (targetSlot && slotItem.id === targetSlot.id) {
            return {
              ...slotItem,
              status: "ASSIGNED" as const,
              assigned_worker_id: sourceWorkerId,
              assigned_worker_label: buildWorkerDisplayLabel(
                sourceWorkerId,
                prev.workers
              ),
            };
          }

          return slotItem;
        });

        return {
          ...prev,
          slots: nextSlots,
        };
      });

      markScheduleChanged(
        `${t("scheduler.audit.boardMoveSwapUpdated")} • ${t("scheduler.audit.sourceSlot")}: ${sourceSlotId} • ${t("scheduler.audit.targetWorker")}: ${targetWorkerId} • ${t("scheduler.audit.day")}: ${targetDayKey}`
      );
    },
    [buildWorkerDisplayLabel, markScheduleChanged, t]
  );

  async function onAutoAssign() {
    if (autoAssignLoading) return;

    try {
      setAutoAssignLoading(true);

      if (!tenantId) {
        throw new Error(t("scheduler.errors.tenantRequiredForAutoAssign"));
      }

      const assignedBefore = state.slots.reduce(
        (acc, s) => acc + (s.status === "ASSIGNED" ? 1 : 0),
        0
      );

      const resp = await fetch("/api/scheduler/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantId,
          tenant: tenantId,
          schedule_date: scheduleStartDate,
          date: scheduleStartDate,
          start_date: scheduleStartDate,
          end_date: scheduleEndDate,
          week_label: weekLabel,
          mode: "auto_assign",
        }),
      });

      const json = (await resp.json()) as SchedulerRunResponse;

      if (!resp.ok || !json.ok || !json.output_json) {
        throw new Error(json.reason || t("scheduler.errors.autoAssignFailed"));
      }

      const nextWorkspaceState = buildInitialWorkspaceState(json.output_json);
      const nextSlots = nextWorkspaceState.slots;
      const nextInsights = nextWorkspaceState.insights ?? state.insights ?? null;
      const nextAssignedHoursByWorker =
        nextWorkspaceState.assignedHoursByWorker ??
        state.assignedHoursByWorker ??
        {};

      const assignedAfter = nextSlots.reduce(
        (acc, s) => acc + (s.status === "ASSIGNED" ? 1 : 0),
        0
      );

      const nextTotalSlots = nextSlots.length;
      const remainingUnassigned = nextTotalSlots - assignedAfter;

      const resolvedWeekLabel =
        nextWorkspaceState.week?.label ??
        json.output_json.state.week?.label ??
        json.output_json.meta?.weekLabel ??
        weekLabel;

      setState({
        ...nextWorkspaceState,
        slots: nextSlots,
        insights: nextInsights,
        assignedHoursByWorker: nextAssignedHoursByWorker,
      });

      setWorkflowStep("fix");
      setWorkflowDirty(true);

      setLastAutoSummary(
        buildAutoAssignSummary({
          assignedBefore,
          assignedAfter,
          remainingUnassigned,
        })
      );

      toast.success({
        title: `${t("scheduler.toast.autoAssignCompleted")} • ${t("scheduler.workspace.week")}: ${resolvedWeekLabel} • ${t("scheduler.boardUI.assigned")}: ${assignedAfter}/${nextTotalSlots} • ${t("scheduler.workspace.remaining")}: ${remainingUnassigned}`,
      });

      appendAuditItem({
        title: t("scheduler.audit.autoAssign"),
        detail: `${t("scheduler.workspace.week")}: ${resolvedWeekLabel} • ${t("scheduler.boardUI.assigned")}: ${assignedAfter}/${nextTotalSlots} • ${t("scheduler.workspace.remaining")}: ${remainingUnassigned}`,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("scheduler.errors.autoAssignFailed");

      toast.error({
        title: t("scheduler.errors.autoAssignFailed"),
        description: message,
      });
    } finally {
      setAutoAssignLoading(false);
    }
  }

  async function onPublish() {
    try {
      setPublishLoading(true);
      setPublishError("");
      setPublishMessage("");

      const issues = runPrePublishCheck({
        slots: state.slots,
        workers: state.workers,
      });

      const currentBlockingIssues = issues.filter(
        (issue) => issue.severity === "blocking"
      );

      if (issues.length > 0) {
        toast.info({
          title: t("scheduler.toast.prePublishCheck"),
          description: issues.map((i) => i.message).join(" • "),
        });

        appendAuditItem({
          title: t("scheduler.audit.prePublishCheck"),
          detail: issues.map((i) => i.message).join(" • "),
        });
      }

      if (ENABLE_PRE_PUBLISH_BLOCK && currentBlockingIssues.length > 0) {
        toast.error({
          title: t("scheduler.errors.cannotPublishSchedule"),
          description: currentBlockingIssues.map((i) => i.message).join(" • "),
        });

        appendAuditItem({
          title: t("scheduler.audit.publishBlocked"),
          detail: currentBlockingIssues.map((i) => i.message).join(" • "),
        });

        return;
      }

      if (!tenantId) {
        throw new Error(t("scheduler.errors.tenantRequiredForPublish"));
      }

      const payload: SchedulerDemoOutputJson = {
        kind: outputJson.kind,
        state,
        policy,
        insights: state.insights ?? null,
        meta: {
          ...(outputJson.meta ?? {}),
          weekLabel,
          confidencePct:
            typeof confidence === "number"
              ? confidence
              : outputJson.meta?.confidencePct ?? 0,
          unassignedSlots: unassigned,
        },
      };

      const resp = await fetch("/api/scheduler/publish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appKey: "scheduler",
          tenant_id: tenantId,
          tenant: tenantId,
          schedule_date: scheduleStartDate,
          date: scheduleStartDate,
          week_label: weekLabel,
          outputJson: payload,
        }),
      });

      const json = (await resp.json()) as PublishResponse;

      if (!resp.ok || !json.ok) {
        throw new Error(json.reason || t("scheduler.errors.publishFailed"));
      }

      const assigned = json.summary?.assignedSlots ?? 0;
      const unassignedSlots = json.summary?.unassignedSlots ?? 0;
      const nextTotal = json.summary?.totalSlots ?? 0;

      setNotificationCandidates(
        Array.isArray(json.notificationCandidates)
          ? json.notificationCandidates
          : []
      );
      setSendMessage("");
      setSendError("");
      setNotifyPreviewResult(null);
      setShowConfirmStage(true);
      setWorkflowStep("publish");
      setWorkflowDirty(false);

      setPublishMessage(
        `${t("scheduler.toast.publishedSuccessfully")} • ${t("scheduler.workspace.week")}: ${json.weekLabel || weekLabel} • ${t("scheduler.boardUI.assigned")}: ${assigned}/${nextTotal} • ${t("scheduler.workspace.unassigned")}: ${unassignedSlots}`
      );

      toast.success({
        title: `${t("scheduler.toast.publishedSuccessfully")} • ${t("scheduler.workspace.week")}: ${json.weekLabel || weekLabel} • ${t("scheduler.boardUI.assigned")}: ${assigned}/${nextTotal} • ${t("scheduler.workspace.unassigned")}: ${unassignedSlots}`,
      });

      appendAuditItem({
        title: t("scheduler.audit.publishSchedule"),
        detail: `${t("scheduler.workspace.week")}: ${json.weekLabel || weekLabel} • ${t("scheduler.boardUI.assigned")}: ${assigned}/${nextTotal} • ${t("scheduler.workspace.unassigned")}: ${unassignedSlots}`,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("scheduler.errors.publishFailed");
      setPublishError(message);
      setShowConfirmStage(false);

      toast.error({
        title: t("scheduler.errors.publishFailed"),
        description: message,
      });
    } finally {
      setPublishLoading(false);
    }
  }

  async function onSendNotifications() {
    try {
      setSendLoading(true);
      setSendError("");

      if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
        throw new Error(t("scheduler.errors.tenantDateRequiredForWhatsApp"));
      }

      const resp = await fetch("/api/messaging/dispatch/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantId,
          start_date: scheduleStartDate,
          end_date: scheduleEndDate,
          mode: "send",
        }),
      });

      const json = (await resp.json()) as {
        ok: boolean;
        mode?: "send";
        tenant_id?: string;
        start_date?: string;
        end_date?: string;
        total_assignments?: number;
        sent?: number;
        failed?: number;
        skipped?: number;
        sent_items?: Array<{
          slot_id: string;
          worker_id: string;
          worker_name?: string;
          worker_phone?: string;
          restaurant_name?: string;
          date?: string;
          shift?: string;
        }>;
        failed_items?: Array<{
          slot_id: string;
          worker_id: string;
          worker_name?: string;
          reason?: string;
        }>;
        skipped_items?: Array<{
          slot_id: string;
          worker_id: string;
          worker_name?: string;
          skip_reason?: string;
        }>;
        error?: string;
        reason?: string;
      };

      if (!resp.ok || !json.ok) {
        throw new Error(
          json.error || json.reason || t("scheduler.errors.whatsAppSendFailed")
        );
      }

      const sentCount = json.sent ?? 0;
      const failedCount = json.failed ?? 0;
      const skippedCount = json.skipped ?? 0;

      setSendMessage(
        `${t("scheduler.toast.whatsAppDispatchCompleted")} • ${t("scheduler.workspace.notify.sent")}: ${sentCount} • ${t("scheduler.workspace.notify.failed")}: ${failedCount} • ${t("scheduler.workspace.notify.skipped")}: ${skippedCount}`
      );

      toast.success({
        title: `${t("scheduler.toast.whatsAppDispatchCompleted")} • ${t("scheduler.workspace.notify.sent")}: ${sentCount} • ${t("scheduler.workspace.notify.failed")}: ${failedCount} • ${t("scheduler.workspace.notify.skipped")}: ${skippedCount}`,
      });

      appendAuditItem({
        title: t("scheduler.audit.whatsAppDispatch"),
        detail: `${t("scheduler.workspace.notify.sent")}: ${sentCount} • ${t("scheduler.workspace.notify.failed")}: ${failedCount} • ${t("scheduler.workspace.notify.skipped")}: ${skippedCount}`,
      });

      setWorkflowStep("confirm");
      setWorkflowDirty(false);
      setShowConfirmStage(false);
      setShowNotifyConfirmModal(false);
      setNotifyPreviewResult(null);
      setNotifyPreviewLoading(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("scheduler.errors.whatsAppSendFailed");

      setSendError(message);

      toast.error({
        title: t("scheduler.errors.whatsAppDispatchFailed"),
        description: message,
      });
    } finally {
      setSendLoading(false);
    }
  }

  function handleOpenMiniDetail(detail: SchedulerMiniDetailData) {
    setMiniDetail(detail);
    setMiniDetailOpen(true);
  }

  function handleCloseMiniDetail() {
    setMiniDetailOpen(false);
  }

  function handleDateRangeChange(start: string, end: string) {
    setScheduleStartDate(start);
    setScheduleEndDate(end);
    onDateRangeChange?.(start, end);
  }

  function handleOpenShiftFocus(slotId: string, dayKey: string) {
    setPickerSlotId(slotId);
    setFocusedSlotId(slotId);
    setHighlightedDayKey(dayKey);
  }

  const weekLabel = getWeekLabelSafe(outputJson, state);
  const canOpenPreview = workflowStep === "publish";
  const isPublishDisabled =
    publishLoading ||
    !workflowDirty ||
    (ENABLE_PRE_PUBLISH_BLOCK && hasBlocking);
  const unassigned = countUnassignedSlots(state);
  const noSendableItems = (notifyPreviewResult?.ready_to_send ?? 0) === 0;
  const notifyReadyCount = notifyPreviewResult?.ready_to_send ?? 0;

  const criticalSlots = useMemo(() => {
    return state.slots.filter((slot) => isSlotUnassigned(slot));
  }, [state.slots]);

  const firstCriticalSlot = criticalSlots[0] ?? null;
  const confidence = getConfidencePctSafe(outputJson, state);

  const totalSlots = state.slots.length;
  const assignedCount = countAssignedSlots(state);
  const coveragePct = getCoveragePct(assignedCount, totalSlots);
  const criticalShiftCount = urgentOpenShiftCount;
  const filledSlots = Math.max(0, totalSlots - unassigned);

  const autoDemoStory = useMemo(() => {
    if (!isDemoMode) {
      return "default" as const;
    }

    if (criticalShiftCount >= 3) {
      return "dispatch" as const;
    }

    if (coveragePct < 85 || unassigned >= 6) {
      return "coverage" as const;
    }

    if (coveragePct >= 92 && unassigned <= 2) {
      return "fulfillment" as const;
    }

    return "default" as const;
  }, [isDemoMode, criticalShiftCount, coveragePct, unassigned]);

  const activeDemoStory = useMemo(() => {
    if (demoStorySource === "query") {
      return demoStoryFromQuery;
    }

    return autoDemoStory;
  }, [demoStorySource, demoStoryFromQuery, autoDemoStory]);

  const demoPresentation = useMemo<DemoPresentation>(() => {
    if (activeDemoStory === "coverage") {
      return {
        heroBadge: t("scheduler.demo.coverage.badge"),
        heroTitle: t("scheduler.demo.coverage.title"),
        heroSubtitle: t("scheduler.demo.coverage.subtitle"),
        coverageLabel: t("scheduler.demo.coverage.cards.coverage.label"),
        coverageHint: t("scheduler.demo.coverage.cards.coverage.hint"),
        openShiftLabel: t("scheduler.demo.coverage.cards.openShift.label"),
        openShiftHint: t("scheduler.demo.coverage.cards.openShift.hint"),
        attentionLabel: t("scheduler.demo.coverage.cards.attention.label"),
        attentionHint: t("scheduler.demo.coverage.cards.attention.hint"),
        confidenceLabel: t("scheduler.demo.coverage.cards.confidence.label"),
        confidenceHint: t("scheduler.demo.coverage.cards.confidence.hint"),
      };
    }

    if (activeDemoStory === "dispatch") {
      return {
        heroBadge: t("scheduler.demo.dispatch.badge"),
        heroTitle: t("scheduler.demo.dispatch.title"),
        heroSubtitle: t("scheduler.demo.dispatch.subtitle"),
        coverageLabel: t("scheduler.demo.dispatch.cards.coverage.label"),
        coverageHint: t("scheduler.demo.dispatch.cards.coverage.hint"),
        openShiftLabel: t("scheduler.demo.dispatch.cards.openShift.label"),
        openShiftHint: t("scheduler.demo.dispatch.cards.openShift.hint"),
        attentionLabel: t("scheduler.demo.dispatch.cards.attention.label"),
        attentionHint: t("scheduler.demo.dispatch.cards.attention.hint"),
        confidenceLabel: t("scheduler.demo.dispatch.cards.confidence.label"),
        confidenceHint: t("scheduler.demo.dispatch.cards.confidence.hint"),
      };
    }

    if (activeDemoStory === "fulfillment") {
      return {
        heroBadge: t("scheduler.demo.fulfillment.badge"),
        heroTitle: t("scheduler.demo.fulfillment.title"),
        heroSubtitle: t("scheduler.demo.fulfillment.subtitle"),
        coverageLabel: t("scheduler.demo.fulfillment.cards.coverage.label"),
        coverageHint: t("scheduler.demo.fulfillment.cards.coverage.hint"),
        openShiftLabel: t("scheduler.demo.fulfillment.cards.openShift.label"),
        openShiftHint: t("scheduler.demo.fulfillment.cards.openShift.hint"),
        attentionLabel: t("scheduler.demo.fulfillment.cards.attention.label"),
        attentionHint: t("scheduler.demo.fulfillment.cards.attention.hint"),
        confidenceLabel: t("scheduler.demo.fulfillment.cards.confidence.label"),
        confidenceHint: t("scheduler.demo.fulfillment.cards.confidence.hint"),
      };
    }

    return {
      heroBadge: t("scheduler.demo.default.badge"),
      heroTitle: t("scheduler.demo.default.title"),
      heroSubtitle: t("scheduler.demo.default.subtitle"),
      coverageLabel: t("scheduler.demo.default.cards.coverage.label"),
      coverageHint: t("scheduler.demo.default.cards.coverage.hint"),
      openShiftLabel: t("scheduler.demo.default.cards.openShift.label"),
      openShiftHint: t("scheduler.demo.default.cards.openShift.hint"),
      attentionLabel: t("scheduler.demo.default.cards.attention.label"),
      attentionHint: t("scheduler.demo.default.cards.attention.hint"),
      confidenceLabel: t("scheduler.demo.default.cards.confidence.label"),
      confidenceHint: t("scheduler.demo.default.cards.confidence.hint"),
    };
  }, [activeDemoStory, t]);

  const demoKpiValues = useMemo<DemoKpiValues>(() => {
    if (activeDemoStory === "dispatch") {
      return {
        coverageValue:
          criticalShiftCount > 0 ? `${criticalShiftCount}` : `${coveragePct}%`,
        openShiftValue: `${unassigned}`,
        attentionValue: `${criticalShiftCount}`,
        confidenceValue:
          typeof confidence === "number" ? `${confidence}%` : "—",
      };
    }

    if (activeDemoStory === "fulfillment") {
      return {
        coverageValue: `${assignedCount}/${totalSlots}`,
        openShiftValue: `${unassigned}`,
        attentionValue: criticalShiftCount === 0 ? "OK" : `${criticalShiftCount}`,
        confidenceValue:
          typeof confidence === "number" ? `${confidence}%` : "—",
      };
    }

    if (activeDemoStory === "coverage") {
      return {
        coverageValue: `${coveragePct}%`,
        openShiftValue: `${unassigned}`,
        attentionValue: `${criticalShiftCount}`,
        confidenceValue:
          typeof confidence === "number" ? `${confidence}%` : "—",
      };
    }

    return {
      coverageValue: `${assignedCount}/${totalSlots}`,
      openShiftValue: `${unassigned}`,
      attentionValue: `${criticalShiftCount}`,
      confidenceValue:
        typeof confidence === "number" ? `${confidence}%` : "—",
    };
  }, [
    activeDemoStory,
    assignedCount,
    totalSlots,
    unassigned,
    criticalShiftCount,
    coveragePct,
    confidence,
  ]);

  const actionStrip = useMemo(() => {
    if (criticalShiftCount > 0) {
      return {
        tone: "red",
        message: `${t("scheduler.workspace.messages.highRisk")}: ${criticalShiftCount}`,
      };
    }

    if (unassigned > 0) {
      return {
        tone: "amber",
        message: `${t("scheduler.workspace.messages.remaining")}: ${unassigned}`,
      };
    }

    return {
      tone: "green",
      message: t("scheduler.workspace.messages.ready"),
    };
  }, [criticalShiftCount, unassigned, t]);

  const coverageTone = getMetricTone(
    coveragePct,
    { good: 90, warn: 70 },
    false
  );

  const openShiftTone = getMetricTone(
    unassigned,
    { good: 0, warn: 3 },
    true
  );

  const criticalTone = getMetricTone(
    criticalShiftCount,
    { good: 0, warn: 2 },
    true
  );

  const confidenceTone =
    typeof confidence === "number"
      ? confidence === 0
        ? "blue"
        : getMetricTone(confidence, { good: 80, warn: 60 }, false)
      : "blue";

  const workflowMeta = useMemo(() => {
    return getWorkflowStepMeta(workflowStep, t);
  }, [workflowStep, t]);

  const mobileTabs: Array<{ key: Tab; label: string }> = [
    { key: "board", label: t("scheduler.board") },
    { key: "gaps", label: t("scheduler.boardUI.openShifts") },
    { key: "insights", label: t("scheduler.insights") },
    { key: "config", label: t("scheduler.workspace.config") },
  ];

  const rightW = focusMode ? "0px" : rightCollapsed ? "56px" : "480px";
  const openShiftsPanelTargetId = "scheduler-open-shifts-panel";

  const nextShiftSlotId = useMemo(() => {
    if (!pickerSlotId) return firstUnassignedSlotId(state);
    return nextUnassignedSlotId(state, pickerSlotId);
  }, [pickerSlotId, state]);

  const drawerOpen = !!slot && !focusMode;
  const drawerTitle = t("scheduler.boardUI.drawerTitle");
  const drawerSubtitle = t("scheduler.boardUI.drawerSubtitle");

  const demoAccent = useMemo(() => {
    return getDemoAccentClasses(activeDemoStory);
  }, [activeDemoStory]);

  function openNextUnassigned() {
    const targetSlotId = !pickerSlotId
      ? firstUnassignedSlotId(state)
      : nextUnassignedSlotId(state, pickerSlotId);

    if (!targetSlotId) {
      return;
    }

    const nextSlot = state.slots.find((s) => s.id === targetSlotId) ?? null;

    setPickerSlotId(targetSlotId);
    setFocusedSlotId(targetSlotId);
    setHighlightedDayKey(nextSlot ? getSlotDayKey(nextSlot) : null);

    toast.info({
      title: nextSlot
        ? `${t("scheduler.toast.movedToNextOpenShift")} • ${getOutletLabel(
            nextSlot
          )} • ${formatSlotTimeLabel(nextSlot)}`
        : t("scheduler.toast.movedToNextOpenShift"),
    });
  }

  async function handleRerun() {
    if (rerunLoading) return;

    try {
      setRerunLoading(true);
      setLastAutoSummary("");
      setWorkflowStep("generate");
      setWorkflowDirty(false);
      setShowConfirmStage(false);
      setShowNotifyConfirmModal(false);
      setNotifyPreviewResult(null);
      setNotifyPreviewLoading(false);

      await Promise.resolve(onRerun?.());
    } finally {
      setRerunLoading(false);
    }
  }

  const assignDrawerActions = (
    <button
      type="button"
      className={[
        "rounded-lg px-2 py-1 text-xs border flex items-center gap-1",
        nextShiftSlotId
          ? "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40"
          : "border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed",
      ].join(" ")}
      onClick={openNextUnassigned}
      disabled={!nextShiftSlotId}
      title={
        nextShiftSlotId
          ? t("scheduler.tooltips.jumpToNextUnassigned")
          : t("scheduler.tooltips.noOtherUnassignedSlot")
      }
      aria-label={t("scheduler.boardUI.nextShift")}
    >
      <ArrowDownCircle size={14} />
      {t("scheduler.boardUI.nextShift")}
    </button>
  );

  function handleCriticalIssuesClick() {
    if (!firstCriticalSlot) return;

    setWorkflowStep("fix");
    setHighlightedDayKey(getSlotDayKey(firstCriticalSlot));
    setFocusedSlotId(firstCriticalSlot.id);

    if (rightCollapsed) {
      setRightCollapsed(false);
    }

    toast.info({
      title: `${t("scheduler.toast.jumpedToCriticalIssue")} • ${getOutletLabel(
        firstCriticalSlot
      )} • ${formatSlotTimeLabel(firstCriticalSlot)}`,
    });
  }

  function buildMiniDetailFromSlot(slotItem: JobSlot): SchedulerMiniDetailData {
    const record = slotItem as unknown as Record<string, unknown>;

    const dayRaw =
      record["dow"] ?? record["day"] ?? record["weekday"] ?? slotItem.dow;

    const dayLabel = formatDayLabel(dayRaw);

    const outletName = getOutletLabel(slotItem);
    const shiftLabel = formatSlotTimeLabel(slotItem);
    const duration = getSlotDurationHours(slotItem);

    const dateLabel = getString(record["date"]) ?? "";

    return {
      dayLabel,
      dateLabel,
      outletName,
      shiftLabel,
      timeLabel: duration > 0 ? `${duration.toFixed(1)}h` : "",
      priorityLabel: "Open Shift",
      openShiftCountLabel: "1 open shift",
      suggestedWorkerName: "",
      suggestedWorkerId: "",
      suggestedWorkerMeta: "",
      confidenceValue: null,
      recommendationReason:
        "Manual review required. No auto recommendation available.",
      insights: ["Shift requires coverage", "No worker assigned"],
      constraints: ["Availability", "Distance", "Work hours"],
    };
  }

  const desktopHeaderActions = headerActionsTarget
    ? createPortal(
        <>
          <button
            type="button"
            className={workspaceIconButtonClass}
            onClick={() => {
              setFocusMode((v) => !v);
              if (!focusMode) {
                setPickerSlotId(null);
                setFocusedSlotId(null);
                setHighlightedDayKey(null);
              }
            }}
            title={
              focusMode
                ? t("scheduler.tooltips.exitFocusMode")
                : t("scheduler.tooltips.focusMode")
            }
            aria-label={
              focusMode
                ? t("scheduler.tooltips.exitFocusMode")
                : t("scheduler.tooltips.focusMode")
            }
          >
            {focusMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>

          {!focusMode && (
            <>
              <button
                type="button"
                className={workspaceIconButtonClass}
                onClick={() => setLeftCollapsed((v) => !v)}
                title={
                  leftCollapsed
                    ? t("scheduler.tooltips.expandConfigPanel")
                    : t("scheduler.tooltips.collapseConfigPanel")
                }
                aria-label={
                  leftCollapsed
                    ? t("scheduler.tooltips.expandConfigPanel")
                    : t("scheduler.tooltips.collapseConfigPanel")
                }
              >
                {leftCollapsed ? (
                  <PanelLeftOpen size={16} />
                ) : (
                  <PanelLeftClose size={16} />
                )}
              </button>

              <button
                type="button"
                className={workspaceIconButtonClass}
                onClick={() => setRightCollapsed((v) => !v)}
                title={
                  rightCollapsed
                    ? t("scheduler.tooltips.expandOpenShiftsPanel")
                    : t("scheduler.tooltips.collapseOpenShiftsPanel")
                }
                aria-label={
                  rightCollapsed
                    ? t("scheduler.tooltips.expandOpenShiftsPanel")
                    : t("scheduler.tooltips.collapseOpenShiftsPanel")
                }
              >
                {rightCollapsed ? (
                  <PanelRightOpen size={16} />
                ) : (
                  <PanelRightClose size={16} />
                )}
              </button>
            </>
          )}

          <button
            type="button"
            className={
              rerunLoading
                ? workspaceDisabledButtonClass
                : workspaceSecondaryButtonClass
            }
            onClick={handleRerun}
            disabled={rerunLoading}
            title={t("scheduler.actions.rerun")}
          >
            <RefreshCw
              className={`h-4 w-4 ${rerunLoading ? "animate-spin" : ""}`}
            />
            {rerunLoading
              ? t("scheduler.status.rerunning")
              : t("scheduler.actions.rerun")}
          </button>

          <button
            type="button"
            className={
              autoAssignLoading
                ? workspaceDisabledButtonClass
                : workspacePrimaryButtonClass
            }
            onClick={onAutoAssign}
            disabled={autoAssignLoading}
            title={t("scheduler.autoAssign")}
          >
            {autoAssignLoading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                {t("scheduler.status.assigning")}
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {t("scheduler.autoAssign")}
              </>
            )}
          </button>

          <button
            type="button"
            className={
              isPublishDisabled
                ? workspaceDisabledButtonClass
                : workspacePrimaryButtonClass
            }
            onClick={onPublish}
            disabled={isPublishDisabled}
            title={
              !workflowDirty
                ? t("scheduler.tooltips.noScheduleChangesToPublish")
                : hasBlocking
                  ? blockingIssues.map((i) => i.message).join(" • ")
                  : t(
                      "scheduler.tooltips.publishBeforeNotificationConfirmation"
                    )
            }
          >
            {publishLoading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>{t("scheduler.status.publishing")}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>{t("scheduler.publish")}</span>
              </>
            )}
          </button>

          <button
            type="button"
            className={
              notifyPreviewLoading || sendLoading || !canOpenPreview
                ? workspaceDisabledButtonClass
                : workspaceSuccessButtonClass
            }
            onClick={handleOpenNotifyPreview}
            disabled={notifyPreviewLoading || sendLoading || !canOpenPreview}
            title={
              !canOpenPreview
                ? t(
                    "scheduler.tooltips.publishBeforeNotificationConfirmation"
                  )
                : noSendableItems
                  ? t("scheduler.tooltips.noWorkersEligibleToNotify")
                  : t("scheduler.tooltips.reviewAndConfirmWorkerNotifications")
            }
          >
            {notifyPreviewLoading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                {t("scheduler.status.loadingPreview")}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {t("scheduler.confirmNotify")}
                {notifyReadyCount > 0 ? ` (${notifyReadyCount})` : ""}
              </>
            )}
          </button>
        </>,
        headerActionsTarget
      )
    : null;

  return (
    <div className="h-full flex flex-col">
      {desktopHeaderActions}

      {isDemoMode ? (
        <>
          <div className="hidden lg:block px-3 py-2">
            <div className="space-y-2">
              <div className="flex items-center justify-end">
                <SchedulerDemoStorySwitcher value={activeDemoStory} />
              </div>

              <div
                className={[
                  "rounded-2xl border px-3 py-3 shadow-sm transition-all duration-300",
                  "overflow-hidden",
                  demoAccent.heroShell,
                ].join(" ")}
              >
                <div className="flex flex-col gap-3 lg:gap-2">
                  <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <div
                          className={[
                            "inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
                            demoAccent.heroBadge,
                          ].join(" ")}
                        >
                          {demoPresentation.heroBadge}
                        </div>

                        <div
                          className={[
                            "inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]",
                            workflowMeta.className,
                          ].join(" ")}
                        >
                          {workflowMeta.label}
                        </div>

                        <div
                          className={[
                            "inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]",
                            getToneBadgeClass(actionStrip.tone),
                          ].join(" ")}
                        >
                          {actionStrip.message}
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {demoPresentation.heroTitle}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {demoPresentation.heroSubtitle}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-3 lg:w-auto">
                      <div
                        className={[
                          "rounded-xl border px-3 py-2",
                          getToneSoftPanelClass(coverageTone),
                        ].join(" ")}
                      >
                        <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                          {demoPresentation.coverageLabel}
                        </div>
                        <div
                          className={`mt-1 text-lg font-semibold ${riskValueClass(
                            coverageTone
                          )}`}
                        >
                          {coveragePct}%
                        </div>
                      </div>

                      <div
                        className={[
                          "rounded-xl border px-3 py-2",
                          getToneSoftPanelClass(confidenceTone),
                        ].join(" ")}
                      >
                        <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                          {demoPresentation.confidenceLabel}
                        </div>
                        <div
                          className={`mt-1 text-lg font-semibold ${riskValueClass(
                            confidenceTone
                          )}`}
                        >
                          {demoKpiValues.confidenceValue}
                        </div>
                      </div>

                      <button
                        type="button"
                        className={[
                          "rounded-xl border px-3 py-2 text-left transition-all duration-300",
                          getToneSoftPanelClass(criticalTone),
                          criticalShiftCount > 0
                            ? "hover:shadow-sm"
                            : "cursor-default",
                        ].join(" ")}
                        onClick={handleCriticalIssuesClick}
                        disabled={criticalShiftCount === 0}
                        title={
                          criticalShiftCount > 0
                            ? t("scheduler.tooltips.jumpToFirstCriticalIssue")
                            : t("scheduler.boardUI.status.noUrgentIssues")
                        }
                      >
                        <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                          {demoPresentation.attentionLabel}
                        </div>
                        <div
                          className={`mt-1 text-lg font-semibold ${riskValueClass(
                            criticalTone
                          )}`}
                        >
                          {demoKpiValues.attentionValue}
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                    <div className="min-w-0">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                        <span>
                          {filledSlots}/{totalSlots} {t("scheduler.boardUI.assigned")}
                        </span>
                        <span>{coveragePct}%</span>
                      </div>

                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                        <div
                          className={[
                            "h-full rounded-full transition-all duration-500",
                            getToneProgressFillClass(coverageTone),
                          ].join(" ")}
                          style={{
                            width: `${Math.max(0, Math.min(coveragePct, 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 lg:flex lg:items-center">
                      <div
                        className={[
                          "rounded-xl border px-3 py-2",
                          getToneSoftPanelClass(openShiftTone),
                          demoAccent.cardRing,
                        ].join(" ")}
                      >
                        <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                          {demoPresentation.openShiftLabel}
                        </div>
                        <div
                          className={`mt-1 text-sm font-semibold ${riskValueClass(
                            openShiftTone
                          )}`}
                        >
                          {demoKpiValues.openShiftValue}
                        </div>
                      </div>

                      <div
                        className={[
                          "rounded-xl border px-3 py-2",
                          getToneSoftPanelClass(criticalTone),
                          demoAccent.cardRing,
                        ].join(" ")}
                      >
                        <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                          {demoPresentation.attentionLabel}
                        </div>
                        <div
                          className={`mt-1 text-sm font-semibold ${riskValueClass(
                            criticalTone
                          )}`}
                        >
                          {criticalShiftCount === 0
                            ? t("scheduler.boardUI.status.noUrgentIssues")
                            : demoPresentation.attentionHint}
                        </div>
                      </div>

                      <div
                        className={[
                          "rounded-xl border px-3 py-2",
                          getToneSoftPanelClass(actionStrip.tone),
                          demoAccent.cardRing,
                        ].join(" ")}
                      >
                        <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                          {t("scheduler.insights")}
                        </div>
                        <div
                          className={`mt-1 text-sm font-semibold ${riskValueClass(
                            actionStrip.tone
                          )}`}
                        >
                          {actionStrip.message}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:hidden px-4 pt-3 pb-2 space-y-2">
            <div className="overflow-x-auto no-scrollbar">
              <div className="inline-flex min-w-full rounded-full bg-slate-100 p-1 dark:bg-slate-900/70">
                <SchedulerDemoStorySwitcher value={activeDemoStory} />
              </div>
            </div>

            <div
              className={[
                "rounded-2xl border px-3 py-3 shadow-sm",
                "overflow-hidden",
                demoAccent.heroShell,
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className={[
                        "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                        demoAccent.heroBadge,
                      ].join(" ")}
                    >
                      {demoPresentation.heroBadge}
                    </div>

                    <div
                      className={[
                        "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                        getToneBadgeClass(actionStrip.tone),
                      ].join(" ")}
                    >
                      {actionStrip.message}
                    </div>
                  </div>

                  <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {demoPresentation.heroTitle}
                  </div>

                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {filledSlots}/{totalSlots} {t("scheduler.boardUI.assigned")}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    {demoPresentation.coverageLabel}
                  </div>
                  <div
                    className={`mt-1 text-xl font-semibold ${riskValueClass(
                      coverageTone
                    )}`}
                  >
                    {coveragePct}%
                  </div>
                </div>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                <div
                  className={[
                    "h-full rounded-full transition-all duration-500",
                    getToneProgressFillClass(coverageTone),
                  ].join(" ")}
                  style={{
                    width: `${Math.max(0, Math.min(coveragePct, 100))}%`,
                  }}
                />
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div
                  className={[
                    "rounded-xl border px-3 py-2",
                    getToneSoftPanelClass(openShiftTone),
                  ].join(" ")}
                >
                  <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    {demoPresentation.openShiftLabel}
                  </div>
                  <div
                    className={`mt-1 text-sm font-semibold ${riskValueClass(
                      openShiftTone
                    )}`}
                  >
                    {demoKpiValues.openShiftValue}
                  </div>
                </div>

                <button
                  type="button"
                  className={[
                    "rounded-xl border px-3 py-2 text-left",
                    getToneSoftPanelClass(criticalTone),
                    criticalShiftCount > 0 ? "active:scale-[0.99]" : "cursor-default",
                  ].join(" ")}
                  onClick={handleCriticalIssuesClick}
                  disabled={criticalShiftCount === 0}
                >
                  <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    {demoPresentation.attentionLabel}
                  </div>
                  <div
                    className={`mt-1 text-sm font-semibold ${riskValueClass(
                      criticalTone
                    )}`}
                  >
                    {demoKpiValues.attentionValue}
                  </div>
                </button>

                <div
                  className={[
                    "rounded-xl border px-3 py-2",
                    getToneSoftPanelClass(confidenceTone),
                  ].join(" ")}
                >
                  <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    {demoPresentation.confidenceLabel}
                  </div>
                  <div
                    className={`mt-1 text-sm font-semibold ${riskValueClass(
                      confidenceTone
                    )}`}
                  >
                    {demoKpiValues.confidenceValue}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="px-3 py-2">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div
              className={[
                riskCardClass(coverageTone),
                demoAccent.cardRing,
                "motion-safe:animate-[fadeIn_240ms_ease-out]",
              ].join(" ")}
            >
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                {demoPresentation.coverageLabel}
              </div>
              <div
                className={`mt-1 text-lg font-semibold ${riskValueClass(
                  coverageTone
                )} transition-all duration-300`}
              >
                {demoKpiValues.coverageValue}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 transition-all duration-300">
                {demoPresentation.coverageHint}
              </div>
            </div>

            <div
              className={[
                riskCardClass(openShiftTone),
                demoAccent.cardRing,
                "motion-safe:animate-[fadeIn_260ms_ease-out]",
              ].join(" ")}
            >
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                {demoPresentation.openShiftLabel}
              </div>
              <div
                className={`mt-1 text-lg font-semibold ${riskValueClass(
                  openShiftTone
                )} transition-all duration-300`}
              >
                {demoKpiValues.openShiftValue}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 transition-all duration-300">
                {demoPresentation.openShiftHint}
              </div>
            </div>

            <button
              type="button"
              className={[
                riskCardClass(criticalTone),
                demoAccent.cardRing,
                "text-left transition-all duration-300 hover:bg-slate-50/80 dark:hover:bg-slate-900/30",
                "motion-safe:animate-[fadeIn_280ms_ease-out]",
                criticalShiftCount > 0 ? "cursor-pointer" : "cursor-default",
              ].join(" ")}
              onClick={handleCriticalIssuesClick}
              disabled={criticalShiftCount === 0}
              title={
                criticalShiftCount > 0
                  ? t("scheduler.tooltips.jumpToFirstCriticalIssue")
                  : t("scheduler.boardUI.status.noUrgentIssues")
              }
            >
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                {demoPresentation.attentionLabel}
              </div>
              <div
                className={`mt-1 text-lg font-semibold ${riskValueClass(
                  criticalTone
                )} transition-all duration-300`}
              >
                {demoKpiValues.attentionValue}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 transition-all duration-300">
                {criticalShiftCount === 0
                  ? t("scheduler.boardUI.status.noUrgentIssues")
                  : demoPresentation.attentionHint}
              </div>
            </button>

            <div
              className={[
                riskCardClass(confidenceTone),
                demoAccent.cardRing,
                "motion-safe:animate-[fadeIn_300ms_ease-out]",
              ].join(" ")}
            >
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                {demoPresentation.confidenceLabel}
              </div>
              <div
                className={`mt-1 text-lg font-semibold ${riskValueClass(
                  confidenceTone
                )} transition-all duration-300`}
              >
                {demoKpiValues.confidenceValue}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 transition-all duration-300">
                {demoPresentation.confidenceHint}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0">
        <div className="lg:hidden h-full min-h-0 overflow-auto">
          <div className="sticky top-0 z-20 bg-white/95 dark:bg-slate-950/95 px-4 pb-2 backdrop-blur">
            <div className="inline-flex w-full rounded-full bg-slate-100 p-1 dark:bg-slate-900/70">
              {mobileTabs.map((item) => {
                const active = tab === item.key;

                return (
                  <button
                    key={item.key}
                    onClick={() => setTab(item.key)}
                    className={[
                      "flex-1 rounded-full py-2 text-xs font-medium transition",
                      active
                        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                        : "text-slate-500",
                    ].join(" ")}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 space-y-4">
            {tab === "board" && (
              <>
                <button
                  className={[
                    "w-full h-11 rounded-xl text-sm font-semibold transition",
                    autoAssignLoading
                      ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                      : "bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.99]",
                  ].join(" ")}
                  onClick={onAutoAssign}
                  disabled={autoAssignLoading}
                >
                  {autoAssignLoading
                    ? t("scheduler.status.assigning")
                    : t("scheduler.autoAssign")}
                </button>

                <ScheduleBoardMobile
                  state={state}
                  policy={policy}
                  setPolicy={setPolicy}
                  onLoadDemo={() => {}}
                  onGenerateSlots={() => {}}
                  onAutoAssign={onAutoAssign}
                  onManualAssign={(slotId: string) => {
                    setPickerSlotId(slotId);
                  }}
                />
              </>
            )}

            {tab === "gaps" && (
              <SchedulerOpenShiftsContent
                showOpenShifts
                groups={mobileOpenShiftGroups}
                canUnassignDrop={false}
                showUnassignDropHint={false}
                enableDrag={false}
                showInstructionBanner={false}
                emptyMessage={t("scheduler.boardUI.empty.noShifts")}
                onAssignClick={(slotId) => {
                  const slotItem =
                    state.slots.find((s) => s.id === slotId) ?? null;

                  if (!slotItem) return;

                  const detail = buildMiniDetailFromSlot(slotItem);

                  handleOpenMiniDetail(detail);
                }}
              />
            )}

            {tab === "insights" && (
              <SchedulerInspectorPanel
                insights={state.insights}
                auditItems={auditItems}
                onRelaxRule={() =>
                  setPolicy({ ...policy, enforce_trained_outlet: false })
                }
                onRebalance={() =>
                  setPolicy({
                    ...policy,
                    fairness_weight: Math.min(0.9, policy.fairness_weight + 0.1),
                  })
                }
                onRerun={onAutoAssign}
              />
            )}

            {tab === "config" && (
              <SchedulerConfigPanel
                weekLabel={weekLabel}
                cutoffLabel="Wed 23:59"
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => {}}
                onGenerateSlots={() => {}}
                onAutoAssign={onAutoAssign}
                onRerun={handleRerun}
                tenantId={tenantId}
                tenantLocked={tenantLocked}
                startDate={scheduleStartDate}
                endDate={scheduleEndDate}
                onDateRangeChange={handleDateRangeChange}
                workerTypeOptions={workerTypeOptions}
                zoneOptions={zoneOptions}
                outletOptions={outletOptions}
                selectedWorkerType={selectedWorkerType}
                setSelectedWorkerType={setSelectedWorkerType}
                selectedZone={selectedZone}
                setSelectedZone={setSelectedZone}
                selectedOutlet={selectedOutlet}
                setSelectedOutlet={setSelectedOutlet}
                selectedStatus={selectedStatus}
                setSelectedStatus={setSelectedStatus}
              />
            )}
          </div>
        </div>

        <div className="hidden lg:flex h-full min-h-0 items-stretch p-4 gap-4 overflow-hidden">
          <section
            className={workspaceRailShellClass}
            style={{ width: leftCollapsed ? "56px" : "320px", flex: "0 0 auto" }}
            aria-label={t("scheduler.workspace.config")}
          >
            {leftCollapsed ? (
              <button
                type="button"
                className="flex h-full min-h-0 w-full items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-900/30"
                onClick={() => setLeftCollapsed(false)}
                title={t("scheduler.tooltips.openScheduleConfig")}
                aria-label={t("scheduler.tooltips.openScheduleConfig")}
              >
                <div className="text-[10px] tracking-widest text-slate-500 rotate-90 select-none">
                  {t("scheduler.workspace.config")}
                </div>
              </button>
            ) : (
              <div className={`${workspaceRailBodyClass} flex flex-col p-3`}>
                <div className="flex-1 min-h-0">
                  <SchedulerConfigPanel
                    weekLabel={weekLabel}
                    cutoffLabel="Wed 23:59"
                    policy={policy}
                    setPolicy={setPolicy}
                    onLoadDemo={() => {}}
                    onGenerateSlots={() => {}}
                    onAutoAssign={onAutoAssign}
                    onRerun={handleRerun}
                    tenantId={tenantId}
                    tenantLocked={tenantLocked}
                    startDate={scheduleStartDate}
                    endDate={scheduleEndDate}
                    onDateRangeChange={handleDateRangeChange}
                    workerTypeOptions={workerTypeOptions}
                    zoneOptions={zoneOptions}
                    outletOptions={outletOptions}
                    selectedWorkerType={selectedWorkerType}
                    setSelectedWorkerType={setSelectedWorkerType}
                    selectedZone={selectedZone}
                    setSelectedZone={setSelectedZone}
                    selectedOutlet={selectedOutlet}
                    setSelectedOutlet={setSelectedOutlet}
                    selectedStatus={selectedStatus}
                    setSelectedStatus={setSelectedStatus}
                  />
                </div>
              </div>
            )}
          </section>

          <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40">
            <div className="flex h-full min-h-0 flex-1 flex-col p-3">
              <div className="mb-2 shrink-0 flex items-center justify-between gap-3">
                <div className="text-sm font-semibold">
                  {t("scheduler.weeklySchedule")}
                </div>

                {isDemoMode ? (
                  <div className="min-w-0 max-w-full">
                    <SchedulerDemoStorySwitcher value={activeDemoStory} />
                  </div>
                ) : null}
              </div>

              <div className="min-h-0 flex-1 overflow-hidden">
                <SchedulerWeeklyBoard
                  state={state}
                  policy={policy}
                  onManualAssign={onManualAssign}
                  onBoardMoveOrSwap={onBoardMoveOrSwap}
                  openShiftsPortalTargetId={openShiftsPanelTargetId}
                  boardWorkerSearch={boardWorkerSearch}
                  setBoardWorkerSearch={setBoardWorkerSearch}
                  selectedWorkerType={selectedWorkerType}
                  selectedZone={selectedZone}
                  selectedOutlet={selectedOutlet}
                  selectedStatus={selectedStatus}
                  highlightedDayKey={highlightedDayKey}
                  focusedSlotId={focusedSlotId}
                  onOpenShiftFocus={handleOpenShiftFocus}
                  startDate={scheduleStartDate}
                  endDate={scheduleEndDate}
                  onDateRangeChange={handleDateRangeChange}
                />
              </div>
            </div>
          </section>

          <section
            className={[
              "relative h-full min-h-0 overflow-hidden",
              workspaceRailShellClass,
              focusMode ? "opacity-0 pointer-events-none" : "opacity-100",
            ].join(" ")}
            style={{ width: rightW, flex: "0 0 auto" }}
            aria-label={t("scheduler.boardUI.openShifts")}
            aria-hidden={focusMode}
          >
            <div
              className={[
                "absolute inset-0 transition-opacity duration-200",
                rightCollapsed && !focusMode
                  ? "opacity-100"
                  : "opacity-0 pointer-events-none",
              ].join(" ")}
              aria-hidden={!rightCollapsed || focusMode}
            >
              <button
                type="button"
                className="flex h-full min-h-0 w-full items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-900/30"
                onClick={() => setRightCollapsed(false)}
                title={t("scheduler.tooltips.openShiftsPanel")}
                aria-label={t("scheduler.tooltips.openShiftsPanel")}
              >
                <div className="text-[10px] tracking-widest text-slate-500 -rotate-90 select-none whitespace-nowrap">
                  {t("scheduler.boardUI.openShifts")}
                </div>
              </button>
            </div>

            <div
              className={[
                "h-full min-h-0 overflow-hidden transition-opacity duration-200",
                rightCollapsed || focusMode
                  ? "opacity-0 pointer-events-none"
                  : "opacity-100",
              ].join(" ")}
              aria-hidden={rightCollapsed || focusMode}
            >
              <div
                className={`scheduler-scrollbar ${workspaceRailBodyClass} flex flex-col`}
              >
                <div className="flex flex-1 min-h-0 flex-col p-3">
                  <div className="mb-2 shrink-0 text-sm font-semibold">
                    {t("scheduler.boardUI.openShifts")}
                  </div>

                  <div
                    id={openShiftsPanelTargetId}
                    className="flex-1 min-h-0 overflow-hidden"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="hidden lg:block">
        <SchedulerDrawer
          open={drawerOpen}
          title={drawerTitle}
          subtitle={drawerSubtitle}
          onClose={() => {
            setPickerSlotId(null);
            setFocusedSlotId(null);
            setHighlightedDayKey(null);
          }}
          actions={assignDrawerActions}
        >
          {slot ? (
            <WorkerPicker
              showBulkTip={true}
              mode="assign"
              currentWorker={null}
              slot={slot}
              workers={state.workers}
              outlets={state.outlets}
              policy={policy}
              slots={state.slots}
              onAssign={(
                workerId: string,
                validation: ManualVsAutoValidationResult
              ) => {
                if (workerId) {
                  if (validation.overrideLevel === "aligned") {
                    toast.success({
                      title: t("scheduler.toast.assignedRecommendedWorker"),
                    });
                  } else if (
                    validation.overrideLevel === "low_risk_override"
                  ) {
                    toast.info({
                      title: t("scheduler.toast.manualOverrideApplied"),
                      description: validation.summary,
                    });
                  } else {
                    toast.error({
                      title: t("scheduler.toast.highRiskOverride"),
                      description: validation.summary,
                    });
                  }
                }
                const nextSlots = buildAssignedSlots(state, slot.id, workerId);
                const nextPickerSlotId = nextUnassignedSlotIdFromSlots(
                  nextSlots,
                  slot.id
                );
                const nextSlot =
                  nextPickerSlotId !== null
                    ? nextSlots.find((s) => s.id === nextPickerSlotId) ?? null
                    : null;
                const nextHighlightedDayKey = nextSlot
                  ? getSlotDayKey(nextSlot)
                  : null;

                setState((prev) => ({
                  ...prev,
                  slots: nextSlots,
                }));

                setWorkflowStep("fix");
                setWorkflowDirty(true);

                appendAuditItem({
                  title: workerId
                    ? t("scheduler.audit.manualAssign")
                    : t("scheduler.audit.manualUnassign"),
                  detail: workerId
                    ? `${t("scheduler.boardUI.shift")}: ${slot.id} • ${t("scheduler.boardUI.worker")}: ${workerId} • ${validation.summary}`
                    : `${t("scheduler.boardUI.shift")}: ${slot.id}`,
                });

                setPickerSlotId(nextPickerSlotId);
                setFocusedSlotId(nextPickerSlotId);
                setHighlightedDayKey(nextHighlightedDayKey);
              }}
              onUnassign={() => {
                setPickerSlotId(null);
                setFocusedSlotId(null);
                setHighlightedDayKey(null);
              }}
            />
          ) : null}
        </SchedulerDrawer>
      </div>

      {showNotifyConfirmModal ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/40 px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t("scheduler.confirmNotify")}
            </div>

            <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {t("scheduler.workspace.notify.description")}
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex justify-between text-sm">
                <span>{t("scheduler.workspace.notify.ready")}</span>
                <span>{notifyPreviewResult?.ready_to_send ?? 0}</span>
              </div>

              <div className="mt-2 flex justify-between text-sm">
                <span>{t("scheduler.workspace.notify.skipped")}</span>
                <span>{notifyPreviewResult?.skipped ?? 0}</span>
              </div>
            </div>

            <div className="mt-4 max-h-60 overflow-y-auto space-y-2">
              {notifyPreviewResult?.preview_items?.map((item) => (
                <div key={item.slot_id} className="border p-2 text-xs rounded-lg">
                  <div className="font-medium">
                    {item.worker_name} ({item.worker_phone})
                  </div>
                  <div className="text-slate-500">
                    {item.restaurant_name} • {item.date} • {item.shift}
                  </div>
                </div>
              ))}
            </div>

            {(notifyPreviewResult?.skipped_items?.length ?? 0) > 0 && (
              <div className="mt-4">
                <div className="text-xs font-semibold text-slate-500 mb-1">
                  {t("scheduler.workspace.notify.skipped")}
                </div>

                <div className="space-y-2">
                  {notifyPreviewResult?.skipped_items?.map((item) => (
                    <div
                      key={item.slot_id}
                      className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs"
                    >
                      <div className="font-medium">
                        {item.worker_name} (
                        {item.worker_phone ||
                          t("scheduler.workspace.notify.noPhone")}
                        )
                      </div>
                      <div className="text-amber-700">
                        {t("scheduler.workspace.notify.reason")}:{" "}
                        {formatSkipReason(item.skip_reason)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
              {t("scheduler.workspace.notify.warning")}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                className={workspaceSecondaryButtonClass}
                onClick={() => setShowNotifyConfirmModal(false)}
                disabled={sendLoading}
              >
                {t("scheduler.admin.cancel")}
              </button>

              <button
                type="button"
                className={
                  sendLoading || noSendableItems
                    ? workspaceDisabledButtonClass
                    : workspaceSuccessButtonClass
                }
                onClick={onSendNotifications}
                disabled={sendLoading || noSendableItems}
              >
                <Send className="h-4 w-4" />
                {sendLoading
                  ? t("scheduler.status.sending")
                  : noSendableItems
                    ? t("scheduler.workspace.notify.none")
                    : t("scheduler.confirmNotify")}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <SchedulerMiniDetailSheet
        open={miniDetailOpen}
        detail={miniDetail}
        onClose={handleCloseMiniDetail}
        onAssign={() => {
          if (!miniDetail) return;
        }}
        onSwap={() => {}}
        onOverride={() => {}}
      />

      <SchedulerMiniWeekPickerSheet
        open={miniWeekPickerOpen}
        startDate={scheduleStartDate}
        endDate={scheduleEndDate}
        onClose={() => setMiniWeekPickerOpen(false)}
        onChange={handleDateRangeChange}
      />
    </div>
  );
}

export default function SchedulerWorkspaceView(props: {
  outputJson: SchedulerDemoOutputJson;
  tenantId?: string;
  onRerun?: () => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
}) {
  return (
    <SchedulerToastProvider>
      <SchedulerWorkspaceViewContent {...props} />
    </SchedulerToastProvider>
  );
}