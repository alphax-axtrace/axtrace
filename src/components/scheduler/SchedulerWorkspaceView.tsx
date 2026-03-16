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
   ====================================================================== */

import React, { useEffect, useMemo, useState } from "react";
import {
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ArrowDownCircle,
} from "lucide-react";
import type { SchedulerPolicy, SchedulerState, JobSlot } from "./types";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";

import ScheduleBoardMobile from "./ui/SchedulerBoardMobile";
import SchedulerWeeklyBoard from "./ui/SchedulerWeeklyBoard";
import SchedulerInspectorPanel, {
  type SchedulerAuditItem,
} from "./ui/SchedulerInspectorPanel";
import SchedulerConfigPanel from "./ui/SchedulerConfigPanel";
import WorkerPicker from "./ui/WorkerPicker";
import { assignSchedulerV1 } from "./engine/assignSchedulerV1";
import {
  SchedulerToastProvider,
  useSchedulerToast,
} from "./ui/SchedulerToastProvider";

type Tab = "board" | "gaps" | "insights" | "config";
type FilterStatus = "all" | "assigned" | "open";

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
  messageText?: string;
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

type SendNotificationsResponse = {
  ok: boolean;
  sent: boolean;
  tenantId?: string | null;
  weekLabel?: string;
  result?: {
    total: number;
    queued: number;
    failed: number;
    items: Array<{
      slotId: string;
      workerId: string;
      workerLabel: string;
      ok: boolean;
      channel: "mock_whatsapp" | "twilio_whatsapp";
      status: "queued" | "sent" | "skipped" | "failed";
      messagePreview: string;
      mobile?: string;
      providerMessageId?: string;
      reason?: string;
      slotCount?: number;
      slotIds?: string[];
    }>;
  };
  reason?: string;
};

/* =========================================================
   Tiny safe helpers (no any)
========================================================= */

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
  const preferredLocations =
    getStringArray(record["preferred_locations"]) ||
    getStringArray(record["zones"]) ||
    getStringArray(record["zone"]);
  return preferredLocations;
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

function pickSlotLabel(slot: JobSlot): string {
  const r = slot as unknown as Record<string, unknown>;
  const dow =
    getString(r["dow"]) ?? getString(r["day"]) ?? getString(r["weekday"]) ?? "";
  const shift = getString(r["shift"]) ?? "";
  const outlet = getString(r["outlet_name"]) ?? getString(r["outlet"]) ?? "";
  const start = getString(r["start"]) ?? getString(r["start_time"]) ?? "";
  const end = getString(r["end"]) ?? getString(r["end_time"]) ?? "";
  const time = start && end ? `${start}–${end}` : start ? start : "";
  const head = [dow, shift].filter(Boolean).join(" ");
  const tail = [outlet, time].filter(Boolean).join(" • ");
  return [head, tail].filter(Boolean).join(" • ") || "Assign Worker";
}

function firstUnassignedSlotId(state: SchedulerState): string | null {
  for (const s of state.slots) {
    if (isSlotUnassigned(s)) return s.id;
  }
  return null;
}

function nextUnassignedSlotId(
  state: SchedulerState,
  afterId: string
): string | null {
  const slots = state.slots;
  const idx = slots.findIndex((s) => s.id === afterId);
  if (idx === -1) return firstUnassignedSlotId(state);

  for (let i = idx + 1; i < slots.length; i++) {
    if (isSlotUnassigned(slots[i])) return slots[i].id;
  }

  for (let i = 0; i <= idx; i++) {
    if (isSlotUnassigned(slots[i])) return slots[i].id;
  }

  return null;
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
  const normalizedSlots: JobSlot[] = outputJson.state.slots.map((slot) => ({
    ...slot,
    flags: Array.isArray(slot.flags) ? slot.flags : [],
  }));

  return {
    ...outputJson.state,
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

function formatHeaderDate(value: string): string {
  const date = fromIsoDate(value);
  if (!date) return value;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function buildWorkspaceWeekRangeLabel(
  start: string,
  end: string,
  fallback: string
): string {
  if (start && end) {
    return `${formatHeaderDate(start)} – ${formatHeaderDate(end)}`;
  }

  if (start) {
    return formatHeaderDate(start);
  }

  if (end) {
    return formatHeaderDate(end);
  }

  return fallback;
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

  const weekStart = args.outputJson.state.week?.week_start || "";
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

/* =========================================================
   Drawer
========================================================= */

function Drawer(props: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { open, title, subtitle, onClose, actions, children } = props;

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
          open ? "opacity-100" : "opacity-0",
          "bg-black/20",
        ].join(" ")}
        onClick={onClose}
      />

      <div
        className={[
          "absolute right-0 top-0 h-full w-[440px] max-w-[92vw]",
          "transition-transform duration-200 ease-out",
          open ? "translate-x-0" : "translate-x-full",
          "bg-white dark:bg-slate-950",
          "border-l border-slate-200 dark:border-slate-800",
          "shadow-2xl",
          "flex flex-col",
        ].join(" ")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{title}</div>
            {subtitle ? (
              <div className="text-xs text-slate-500 mt-0.5 truncate">
                {subtitle}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {actions}
            <button
              type="button"
              className="rounded-lg px-2 py-1 text-sm border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40"
              onClick={onClose}
              aria-label="Close"
              title="Close"
            >
              ×
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-auto p-4">{children}</div>
      </div>
    </div>
  );
}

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

  const toast = useSchedulerToast();

  const [tab, setTab] = useState<Tab>("board");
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

  useEffect(() => {
    setState(buildInitialWorkspaceState(outputJson));
    setPolicy(outputJson.policy);
    setLastAutoSummary("");
    setPublishMessage("");
    setPublishError("");
    setNotificationCandidates([]);
    setSendMessage("");
    setSendError("");
    setPickerSlotId(null);
    setFocusedSlotId(null);
    setHighlightedDayKey(null);
    setAuditItems([]);

    const nextRange = resolveInitialDateRange({
      outputJson,
      startDate: startDateProp,
      endDate: endDateProp,
    });

    setScheduleStartDate(nextRange.start);
    setScheduleEndDate(nextRange.end);
  }, [outputJson, startDateProp, endDateProp]);

  const [policy, setPolicy] = useState<SchedulerPolicy>(outputJson.policy);
  const [lastAutoSummary, setLastAutoSummary] = useState<string>("");
  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);
  const [focusedSlotId, setFocusedSlotId] = useState<string | null>(null);
  const [highlightedDayKey, setHighlightedDayKey] = useState<string | null>(
    null
  );
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(false);
  const [rightCollapsed, setRightCollapsed] = useState<boolean>(false);
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [publishLoading, setPublishLoading] = useState<boolean>(false);
  const [publishMessage, setPublishMessage] = useState<string>("");
  const [publishError, setPublishError] = useState<string>("");
  const [notificationCandidates, setNotificationCandidates] = useState<
    NotificationCandidate[]
  >([]);
  const [sendLoading, setSendLoading] = useState<boolean>(false);
  const [sendMessage, setSendMessage] = useState<string>("");
  const [sendError, setSendError] = useState<string>("");
  const [auditItems, setAuditItems] = useState<SchedulerAuditItem[]>([]);

  const [selectedWorkerType, setSelectedWorkerType] = useState<string>("all");
  const [selectedZone, setSelectedZone] = useState<string>("all");
  const [selectedOutlet, setSelectedOutlet] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] =
    useState<FilterStatus>("all");

  const tenantId = useMemo(() => {
    return (
      tenantIdProp?.trim().toLowerCase() || resolveTenantIdFromUrl() || ""
    ).trim();
  }, [tenantIdProp]);

  const tenantLocked = Boolean(tenantId);

  const slot = useMemo(() => {
    if (!pickerSlotId) return null;
    return state.slots.find((s) => s.id === pickerSlotId) ?? null;
  }, [pickerSlotId, state.slots]);

  const gaps = state.insights?.gaps ?? [];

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

  const notificationWorkerCount = useMemo(() => {
    return new Set(
      notificationCandidates
        .map((candidate) => candidate.workerId?.trim())
        .filter((workerId): workerId is string => Boolean(workerId))
    ).size;
  }, [notificationCandidates]);

  function onManualAssign(slotId: string, workerId: string | null) {
    setState((prev) => {
      const nextSlots: JobSlot[] = prev.slots.map((s) => {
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

      return {
        ...prev,
        slots: nextSlots,
      };
    });
  }

  function appendAuditItem(item: {
    title: string;
    detail?: string;
  }) {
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
  }

  function buildWorkerDisplayLabel(
    workerId: string,
    workers: SchedulerState["workers"]
  ): string {
    const worker = workers.find((w) => w.id === workerId);
    if (!worker) return workerId;
    return worker.name?.trim() ? `${worker.id} — ${worker.name}` : worker.id;
  }

  function onBoardMoveOrSwap(
    sourceSlotId: string,
    targetWorkerId: string,
    targetDayKey: string
  ) {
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
  }

  function onAutoAssign() {
    const assignedBefore = state.slots.reduce(
      (acc, s) => acc + (s.status === "ASSIGNED" ? 1 : 0),
      0
    );

    const inputSlots: JobSlot[] = state.slots.map((slotItem) => ({
      ...slotItem,
      flags: Array.isArray(slotItem.flags) ? slotItem.flags : [],
    }));

    const res = assignSchedulerV1({
      weekLabel: state.week.label,
      weekStart: state.week.week_start,
      outlets: state.outlets,
      workers: state.workers,
      slots: inputSlots,
      policy,
    });

    const assignedAfter = res.slots.reduce(
      (acc, s) => acc + (s.status === "ASSIGNED" ? 1 : 0),
      0
    );

    const totalSlots = res.slots.length;
    const remainingUnassigned = totalSlots - assignedAfter;

    setState((prev) => ({
      ...prev,
      policy,
      slots: res.slots,
      insights: res.insights,
      assignedHoursByWorker: res.assignedHoursByWorker,
    }));

    setLastAutoSummary(
      buildAutoAssignSummary({
        assignedBefore,
        assignedAfter,
        remainingUnassigned,
      })
    );

    toast.success({
      title: `Auto Assign completed • Week: ${state.week.label} • Assigned: ${assignedAfter}/${totalSlots} • Remaining: ${remainingUnassigned}`,
    });

    appendAuditItem({
      title: "Auto Assign",
      detail: `Week: ${state.week.label} • Assigned: ${assignedAfter}/${totalSlots} • Remaining: ${remainingUnassigned}`,
    });

    onRerun?.();
  }

  async function onPublish() {
    try {
      setPublishLoading(true);
      setPublishError("");
      setPublishMessage("");

      if (!tenantId) {
        throw new Error("Tenant ID is required for publish.");
      }

      const payload: SchedulerDemoOutputJson = {
        kind: outputJson.kind,
        state,
        policy,
        insights: state.insights ?? null,
        meta: {
          ...outputJson.meta,
          weekLabel,
          confidencePct:
            typeof confidence === "number"
              ? confidence
              : outputJson.meta.confidencePct,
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
          tenantId,
          outputJson: payload,
        }),
      });

      const json = (await resp.json()) as PublishResponse;

      if (!resp.ok || !json.ok) {
        throw new Error(json.reason || "Failed to publish schedule.");
      }

      const assigned = json.summary?.assignedSlots ?? 0;
      const unassignedSlots = json.summary?.unassignedSlots ?? 0;
      const total = json.summary?.totalSlots ?? 0;

      setNotificationCandidates(
        Array.isArray(json.notificationCandidates)
          ? json.notificationCandidates
          : []
      );
      setSendMessage("");
      setSendError("");

      setPublishMessage(
        `Published successfully • Week: ${json.weekLabel || weekLabel
        } • Assigned: ${assigned}/${total} • Unassigned: ${unassignedSlots}`
      );

      toast.success({
        title: `Published successfully • Week: ${json.weekLabel || weekLabel
          } • Assigned: ${assigned}/${total} • Unassigned: ${unassignedSlots}`,
      });

      appendAuditItem({
        title: "Publish Schedule",
        detail: `Week: ${json.weekLabel || weekLabel} • Assigned: ${assigned}/${total} • Unassigned: ${unassignedSlots}`,
      });

    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to publish schedule.";
      setPublishError(message);

      toast.error({
        title: "Publish failed",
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
      setSendMessage("");

      if (!notificationCandidates.length) {
        throw new Error(
          "No notification candidates available. Please publish schedule first."
        );
      }

      const resp = await fetch("/api/scheduler/send-notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appKey: "scheduler",
          weekLabel,
          notificationCandidates,
        }),
      });

      const json = (await resp.json()) as SendNotificationsResponse;

      if (!resp.ok || !json.ok) {
        throw new Error(json.reason || "Failed to send notifications.");
      }

      const total = json.result?.total ?? 0;
      const queued = json.result?.queued ?? 0;
      const failed = json.result?.failed ?? 0;
      const items = Array.isArray(json.result?.items) ? json.result.items : [];

      const sentCount = items.filter((item) => item.status === "sent").length;
      const queuedCount = items.filter(
        (item) => item.status === "queued"
      ).length;
      const skippedCount = items.filter(
        (item) => item.status === "skipped"
      ).length;

      const usedRealWhatsapp = items.some(
        (item) => item.channel === "twilio_whatsapp"
      );

      if (usedRealWhatsapp) {
        setSendMessage(
          `WhatsApp notifications processed • Week: ${json.weekLabel || weekLabel
          } • Workers: ${total} • Sent: ${sentCount} • Failed: ${failed}${skippedCount ? ` • Skipped: ${skippedCount}` : ""
          }`
        );

        toast.success({
          title: `WhatsApp notifications processed • Week: ${json.weekLabel || weekLabel
            } • Workers: ${total} • Sent: ${sentCount} • Failed: ${failed}${skippedCount ? ` • Skipped: ${skippedCount}` : ""
            }`,
        });

        appendAuditItem({
          title: "Send Notifications",
          detail: `Week: ${json.weekLabel || weekLabel} • Workers: ${total} • Sent: ${sentCount} • Failed: ${failed}${skippedCount ? ` • Skipped: ${skippedCount}` : ""}`,
        });

      } else {
        setSendMessage(
          `Notifications queued • Week: ${json.weekLabel || weekLabel
          } • Workers: ${total} • Queued: ${queuedCount || queued
          } • Failed: ${failed}${skippedCount ? ` • Skipped: ${skippedCount}` : ""
          }`
        );

        toast.info({
          title: `Notifications queued • Week: ${json.weekLabel || weekLabel
            } • Workers: ${total} • Queued: ${queuedCount || queued
            } • Failed: ${failed}${skippedCount ? ` • Skipped: ${skippedCount}` : ""
            }`,
        });

        appendAuditItem({
          title: "Notifications queued",
          detail: `Week: ${json.weekLabel || weekLabel} • Workers: ${total} • Queued: ${queuedCount || queued} • Failed: ${failed}${skippedCount ? ` • Skipped: ${skippedCount}` : ""}`,
        });

      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to send notifications.";
      setSendError(message);

      toast.error({
        title: "Send notifications failed",
        description: message,
      });
    } finally {
      setSendLoading(false);
    }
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
    if (rightCollapsed) {
      setRightCollapsed(false);
    }
  }

  const weekLabel = state.week?.label ?? outputJson.state.week.label;
  const workspaceWeekRangeLabel = buildWorkspaceWeekRangeLabel(
    scheduleStartDate,
    scheduleEndDate,
    weekLabel
  );
  const unassigned = countUnassignedSlots(state);
  const confidence =
    getNum(state.insights?.confidence) !== null
      ? Math.round((getNum(state.insights?.confidence) ?? 0) * 100)
      : getNum(outputJson.meta.confidencePct);

  function tabBtn(active: boolean): string {
    return [
      "rounded-lg px-3 py-1.5 text-xs",
      active
        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
        : "border border-slate-200 dark:border-slate-800",
    ].join(" ");
  }

  function iconBtn(active: boolean): string {
    return [
      "rounded-lg p-2 border text-xs",
      "transition-colors",
      active
        ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
        : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900/40",
    ].join(" ");
  }

  const showDesktopConfigRail = !focusMode;
  const showInsightsPanel = false;
  const leftW = leftCollapsed ? "56px" : "320px";
  const rightW = focusMode ? "0px" : rightCollapsed ? "40px" : "360px";
  const openShiftsPanelTargetId = "scheduler-open-shifts-panel";

  const drawerOpen = !!slot && !focusMode;
  const drawerTitle = slot ? "Assign Worker" : "Assign Worker";
  const drawerSubtitle = slot ? pickSlotLabel(slot) : undefined;

  function openNextUnassigned() {
    if (!pickerSlotId) {
      const first = firstUnassignedSlotId(state);
      if (first) {
        setPickerSlotId(first);
        setFocusedSlotId(first);
        const firstSlot = state.slots.find((s) => s.id === first) ?? null;
        setHighlightedDayKey(firstSlot ? getSlotDayKey(firstSlot) : null);
      }
      return;
    }
    const next = nextUnassignedSlotId(state, pickerSlotId);
    if (next) {
      setPickerSlotId(next);
      setFocusedSlotId(next);
      const nextSlot = state.slots.find((s) => s.id === next) ?? null;
      setHighlightedDayKey(nextSlot ? getSlotDayKey(nextSlot) : null);
    }
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold truncate">
            Scheduler Agent — Operational
          </div>

          <div className="text-xs text-slate-500 mt-0.5 truncate">
            Week: {workspaceWeekRangeLabel}
            {tenantId ? ` • Tenant: ${tenantId}` : ""}
            {` • Unassigned: ${unassigned}`}
            {typeof confidence === "number"
              ? ` • Confidence: ${confidence}%`
              : ""}
          </div>

          {/* {lastAutoSummary.trim() ? (
            <div className="mt-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 px-3 py-2">
              <div className="flex items-start justify-between gap-3">
                <div className="whitespace-pre-wrap leading-relaxed">
                  {lastAutoSummary}
                </div>
                <button
                  type="button"
                  className="shrink-0 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                  onClick={() => setLastAutoSummary("")}
                  aria-label="Dismiss auto-assign summary"
                  title="Dismiss"
                >
                  ×
                </button>
              </div>
            </div>
          ) : null}

          {publishMessage ? (
            <div className="mt-2 text-xs rounded-xl border border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/40 dark:bg-emerald-950/20 px-3 py-2 text-emerald-700 dark:text-emerald-300">
              <div className="flex items-start justify-between gap-3">
                <div className="whitespace-pre-wrap leading-relaxed">
                  {publishMessage}
                </div>
                <button
                  type="button"
                  className="shrink-0 opacity-70 hover:opacity-100"
                  onClick={() => setPublishMessage("")}
                  aria-label="Dismiss publish message"
                  title="Dismiss"
                >
                  ×
                </button>
              </div>
            </div>
          ) : null}

          {publishError ? (
            <div className="mt-2 text-xs rounded-xl border border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20 px-3 py-2 text-red-700 dark:text-red-300">
              <div className="flex items-start justify-between gap-3">
                <div className="whitespace-pre-wrap leading-relaxed">
                  {publishError}
                </div>
                <button
                  type="button"
                  className="shrink-0 opacity-70 hover:opacity-100"
                  onClick={() => setPublishError("")}
                  aria-label="Dismiss publish error"
                  title="Dismiss"
                >
                  ×
                </button>
              </div>
            </div>
          ) : null}

          {sendMessage ? (
            <div className="mt-2 text-xs rounded-xl border border-blue-200 bg-blue-50/80 dark:border-blue-900/40 dark:bg-blue-950/20 px-3 py-2 text-blue-700 dark:text-blue-300">
              <div className="flex items-start justify-between gap-3">
                <div className="whitespace-pre-wrap leading-relaxed">
                  {sendMessage}
                </div>
                <button
                  type="button"
                  className="shrink-0 opacity-70 hover:opacity-100"
                  onClick={() => setSendMessage("")}
                  aria-label="Dismiss send message"
                  title="Dismiss"
                >
                  ×
                </button>
              </div>
            </div>
          ) : null}

          {sendError ? (
            <div className="mt-2 text-xs rounded-xl border border-amber-200 bg-amber-50/80 dark:border-amber-900/40 dark:bg-amber-950/20 px-3 py-2 text-amber-700 dark:text-amber-300">
              <div className="flex items-start justify-between gap-3">
                <div className="whitespace-pre-wrap leading-relaxed">
                  {sendError}
                </div>
                <button
                  type="button"
                  className="shrink-0 opacity-70 hover:opacity-100"
                  onClick={() => setSendError("")}
                  aria-label="Dismiss send error"
                  title="Dismiss"
                >
                  ×
                </button>
              </div>
            </div>
          ) : null} */}
        </div>

        <div className="flex gap-2 lg:hidden">
          <button className={tabBtn(tab === "board")} onClick={() => setTab("board")}>
            Board
          </button>
          <button className={tabBtn(tab === "gaps")} onClick={() => setTab("gaps")}>
            Gaps
          </button>
          <button
            className={tabBtn(tab === "insights")}
            onClick={() => setTab("insights")}
          >
            Insights
          </button>
          <button className={tabBtn(tab === "config")} onClick={() => setTab("config")}>
            Config
          </button>
        </div>

        <div className="hidden lg:flex gap-2 items-center">
          <button
            type="button"
            className={iconBtn(focusMode)}
            onClick={() => {
              setFocusMode((v) => !v);
              if (!focusMode) {
                setPickerSlotId(null);
                setFocusedSlotId(null);
                setHighlightedDayKey(null);
              }
            }}
            title={focusMode ? "Exit focus mode" : "Focus mode"}
            aria-label={focusMode ? "Exit focus mode" : "Focus mode"}
          >
            {focusMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>

          {!focusMode && (
            <>
              <button
                type="button"
                className={iconBtn(leftCollapsed)}
                onClick={() => setLeftCollapsed((v) => !v)}
                title={leftCollapsed ? "Expand config panel" : "Collapse config panel"}
                aria-label={
                  leftCollapsed ? "Expand config panel" : "Collapse config panel"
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
                className={iconBtn(rightCollapsed)}
                onClick={() => setRightCollapsed((v) => !v)}
                title={
                  rightCollapsed
                    ? "Expand open shifts panel"
                    : "Collapse open shifts panel"
                }
                aria-label={
                  rightCollapsed
                    ? "Expand open shifts panel"
                    : "Collapse open shifts panel"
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

          <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1" />

          <button
            className="rounded-lg px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800"
            onClick={() => {
              setLastAutoSummary("");
              onRerun?.();
            }}
            title="Re-run scheduler"
          >
            Re-run
          </button>

          <button
            className="rounded-lg px-3 py-1.5 text-xs bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
            onClick={onAutoAssign}
            title="Auto-assign"
          >
            Auto Assign
          </button>

          <button
            className="rounded-lg px-3 py-1.5 text-xs border border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-500 dark:text-slate-950"
            onClick={onPublish}
            disabled={publishLoading}
            title="Publish schedule"
          >
            {publishLoading ? "Publishing..." : "Publish"}
          </button>

          <button
            className="rounded-lg px-3 py-1.5 text-xs border border-blue-300 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 dark:border-blue-800 dark:bg-blue-500 dark:text-slate-950"
            onClick={onSendNotifications}
            disabled={sendLoading || notificationWorkerCount === 0}
            title="Send notifications"
          >
            {sendLoading
              ? "Sending..."
              : `Send Notifications${notificationWorkerCount ? ` (${notificationWorkerCount})` : ""
              }`}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <div className="lg:hidden h-full min-h-0 overflow-auto p-4">
          <div className="mb-4 flex gap-2 flex-wrap">
            <button
              className="rounded-lg px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800"
              onClick={() => {
                setLastAutoSummary("");
                onRerun?.();
              }}
            >
              Re-run
            </button>

            <button
              className="rounded-lg px-3 py-1.5 text-xs bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
              onClick={onAutoAssign}
            >
              Auto Assign
            </button>

            <button
              className="rounded-lg px-3 py-1.5 text-xs border border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-500 dark:text-slate-950"
              onClick={onPublish}
              disabled={publishLoading}
            >
              {publishLoading ? "Publishing..." : "Publish"}
            </button>

            <button
              className="rounded-lg px-3 py-1.5 text-xs border border-blue-300 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 dark:border-blue-800 dark:bg-blue-500 dark:text-slate-950"
              onClick={onSendNotifications}
              disabled={sendLoading || notificationWorkerCount === 0}
            >
              {sendLoading
                ? "Sending..."
                : `Send${notificationWorkerCount ? ` (${notificationWorkerCount})` : ""}`}
            </button>
          </div>

          {tab === "board" && (
            <div className="max-w-3xl">
              <ScheduleBoardMobile
                state={state}
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => { }}
                onGenerateSlots={() => { }}
                onAutoAssign={onAutoAssign}
                onManualAssign={(slotId: string) => {
                  setPickerSlotId(slotId);
                  setFocusedSlotId(slotId);
                }}
              />

              {slot && (
                <div className="mt-4">
                  <WorkerPicker
                    slot={slot}
                    workers={state.workers}
                    outlets={state.outlets}
                    policy={policy}
                    slots={state.slots}
                    onClose={() => {
                      setPickerSlotId(null);
                      setFocusedSlotId(null);
                      setHighlightedDayKey(null);
                    }}
                    onAssign={(workerId) => {
                      onManualAssign(slot.id, workerId);
                      setPickerSlotId(null);
                      setFocusedSlotId(null);
                      setHighlightedDayKey(null);
                    }}
                    onUnassign={() => {
                      onManualAssign(slot.id, null);
                      setPickerSlotId(null);
                      setFocusedSlotId(null);
                      setHighlightedDayKey(null);
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {tab === "gaps" && (
            <div className="max-w-3xl space-y-2">
              <div className="text-base font-semibold">Gaps</div>

              {gaps.length ? (
                gaps.map((g, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"
                  >
                    <div className="text-sm font-semibold">
                      {g.outlet_name} • {g.shift} • {g.dow}
                    </div>

                    <div className="text-xs text-slate-500 mt-1">
                      Missing: {g.missing}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-500">No gaps.</div>
              )}
            </div>
          )}

          {tab === "insights" && (
            <div className="max-w-3xl">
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
            </div>
          )}

          {tab === "config" && (
            <div className="max-w-3xl">
              <SchedulerConfigPanel
                weekLabel={weekLabel}
                cutoffLabel="Wed 23:59"
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => { }}
                onGenerateSlots={() => { }}
                onAutoAssign={onAutoAssign}
                onRerun={onAutoAssign}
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
          )}
        </div>

        <div className="hidden lg:flex h-full min-h-0 p-4 gap-4">
          {showDesktopConfigRail ? (
            <section
              className="min-h-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden transition-all duration-200 ease-out"
              style={{ width: leftW }}
              aria-label="Schedule Config Panel"
            >
              {leftCollapsed ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-[10px] tracking-widest text-slate-500 rotate-90 select-none">
                    CONFIG
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-0 overflow-auto p-3">
                  <SchedulerConfigPanel
                    weekLabel={weekLabel}
                    cutoffLabel="Wed 23:59"
                    policy={policy}
                    setPolicy={setPolicy}
                    onLoadDemo={() => { }}
                    onGenerateSlots={() => { }}
                    onAutoAssign={onAutoAssign}
                    onRerun={onAutoAssign}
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
              )}
            </section>
          ) : null}

          <section className="flex-1 min-w-0 min-h-0 overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40">
            <div className="p-3">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="text-sm font-semibold">Weekly Schedule</div>
              </div>

              <SchedulerWeeklyBoard
                state={state}
                policy={policy}
                onManualAssign={onManualAssign}
                onBoardMoveOrSwap={onBoardMoveOrSwap}
                openShiftsPortalTargetId={openShiftsPanelTargetId}
                selectedWorkerType={selectedWorkerType}
                selectedZone={selectedZone}
                selectedOutlet={selectedOutlet}
                selectedStatus={selectedStatus}
                highlightedDayKey={highlightedDayKey}
                focusedSlotId={focusedSlotId}
                onOpenShiftFocus={handleOpenShiftFocus}
              />
            </div>
          </section>

          <section
            className={[
              "relative min-h-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden transition-all duration-200 ease-out",
              focusMode ? "opacity-0 pointer-events-none" : "opacity-100",
            ].join(" ")}
            style={{ width: rightW }}
            aria-label="Open Shifts Panel"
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
              <div className="h-full flex items-center justify-center">
                <div className="text-[10px] tracking-widest text-slate-500 -rotate-90 select-none whitespace-nowrap">
                  OPEN SHIFTS
                </div>
              </div>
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
              <div className="h-full min-h-0 overflow-auto">
                <div className="p-3">
                  <div className="text-sm font-semibold mb-2">Open Shifts</div>

                  <div id={openShiftsPanelTargetId} className="min-h-[120px]" />

                  {!showInsightsPanel ? (
                    <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 px-3 py-2 text-[11px] text-slate-500">
                      Weekly Insights is temporarily hidden in this step.
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>

          {!focusMode && showInsightsPanel ? (
            <section
              className="min-h-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden transition-all duration-200 ease-out"
              style={{ width: "360px" }}
              aria-label="Weekly Insights Panel"
            >
              <div className="h-full min-h-0 overflow-auto">
                <div className="p-3">
                  <div className="text-sm font-semibold mb-2">Weekly Insights</div>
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
                </div>
              </div>
            </section>
          ) : null}
        </div>
      </div>

      <div className="hidden lg:block">
        <Drawer
          open={drawerOpen}
          title={drawerTitle}
          subtitle={drawerSubtitle}
          onClose={() => {
            setPickerSlotId(null);
            setFocusedSlotId(null);
            setHighlightedDayKey(null);
          }}
          actions={
            <button
              type="button"
              className="rounded-lg px-2 py-1 text-xs border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40 flex items-center gap-1"
              onClick={openNextUnassigned}
              title="Jump to next unassigned slot"
              aria-label="Next unassigned slot"
            >
              <ArrowDownCircle size={14} />
              Next
            </button>
          }
        >
          {slot ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/40 px-3 py-2">
                <div className="text-xs text-slate-500">Selected slot</div>
                <div className="text-sm font-semibold mt-0.5">
                  {pickSlotLabel(slot)}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Tip: Assign a worker, then click{" "}
                  <span className="font-semibold">Next</span> to continue bulk
                  assignment.
                </div>
              </div>

              <WorkerPicker
                slot={slot}
                workers={state.workers}
                outlets={state.outlets}
                policy={policy}
                slots={state.slots}
                onClose={() => {
                  setPickerSlotId(null);
                  setFocusedSlotId(null);
                  setHighlightedDayKey(null);
                }}
                onAssign={(workerId) => {
                  onManualAssign(slot.id, workerId);

                  const next = nextUnassignedSlotId(state, slot.id);
                  if (next) {
                    setPickerSlotId(next);
                    setFocusedSlotId(next);
                    const nextSlot = state.slots.find((s) => s.id === next) ?? null;
                    setHighlightedDayKey(
                      nextSlot ? getSlotDayKey(nextSlot) : null
                    );
                  } else {
                    setPickerSlotId(null);
                    setFocusedSlotId(null);
                    setHighlightedDayKey(null);
                  }
                }}
                onUnassign={() => {
                  onManualAssign(slot.id, null);
                  setFocusedSlotId(slot.id);
                  setHighlightedDayKey(getSlotDayKey(slot));
                }}
              />
            </div>
          ) : null}
        </Drawer>
      </div>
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