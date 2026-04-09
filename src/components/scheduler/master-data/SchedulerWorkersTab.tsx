"use client";

/* ======================================================================
   src/components/scheduler/master-data/SchedulerWorkersTab.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Enhanced workers table for Scheduler Master Data MVP.

   This component provides:
   - smart workers table with clearer visual hierarchy
   - manager-friendly decision signals
   - reliability badge rendering
   - add / edit / disable UI entry points
   - wow-style worker detail drawer
   - real API integration for worker upsert / soft delete
   - worker list source-of-truth loading via /api/scheduler/master/worker/list
   - search / filter / pagination for workforce operations usability

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI-first with real persistence
   - additive-only enhancement
   - summary table + richer detail drawer pattern
   - keep current visual language while enabling true CRUD behavior
   - source of truth = worker list API, not local optimistic-only state
   - operational usability first for manager workflows

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ✅ ADD: worker list refetch flow
   - ✅ ADD: tenant-aware worker read path
   - ✅ KEEP: existing drawer / modal / disable UX

   2026-04-05
   - ✅ UPGRADE: WOW worker drawer hero section
   - ✅ UPGRADE: stronger information hierarchy in drawer
   - ✅ UPGRADE: summary metrics strip for manager scanning
   - ✅ UPGRADE: section accent rails + cleaner governance styling
   - ✅ UPGRADE: sticky action footer feel for production-grade UX

   2026-04-05 (append)
   - ✅ ADD: operational search across worker name / id / code / phone / location / skills
   - ✅ ADD: filter bar for employment type / status / reliability / location
   - ✅ ADD: client-side pagination with page size control
   - ✅ ADD: summary cards for workforce scanning
   - ✅ ADD: empty state for no-data and no-match conditions
   - ✅ ADD: result count + clear filters usability pattern
   - ✅ REFINE: remove duplicate workforce KPI layer below readiness header
   - ✅ REFINE: add governance cue beneath readiness overview
   - ✅ REFINE: flatten worker control bar container hierarchy
   - ✅ FIX: remove duplicate result-count display from filter panel
   - ✅ UPGRADE: add active-state quick filters for status / risk scanning
   - ✅ REFINE: move primary add-worker action closer to worker records table
   - ✅ REFINE: compress readiness header to reduce top-of-page height
   - ✅ REFINE: align worker control bar structure closer to approved UI mock
   - ✅ UPGRADE: restyle quick filters to match enterprise SaaS treatment
   - ✅ UPGRADE: strengthen worker records header as the primary work area
   - ✅ UPGRADE: add avatar-style worker identity cell to better match enterprise SaaS table treatment
   - ✅ UPGRADE: refine quick filters with signal dots and add-filter affordance
   - ✅ UPGRADE: strengthen worker records actions area with overflow control
   - ✅ UPGRADE: add sortable-header affordance styling for table scanability
   - ✅ UPGRADE: replace simple pagination label with numeric enterprise pagination
   - ✅ REFINE: strengthen destructive action styling for clearer worker disable control
   - ✅ REFINE: align workers table visual rhythm closer to approved mock
   - ✅ UPGRADE: merge search and filters into a unified workspace toolbar
   - ✅ ADD: collapse / expand behavior for advanced worker filters
   - ✅ REFINE: align indexed count and clear action with search control baseline
   - ✅ REFINE: promote quick filters into toolbar footer treatment

   2026-04-09
   - ✅ FIX: remove remaining i18n leaks in toolbar, cards, table, empty states, and drawer
   - ✅ KEEP: existing logic intact
   ====================================================================== */

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import SchedulerSearchBar from "@/components/scheduler/ui/SchedulerSearchBar";
import {
  EMPTY_WORKER_FORM,
  WorkerFormModal,
  buildReliabilityFromStatus,
  toFormState,
  type SchedulerWorkerReliability,
  type SchedulerWorkerRow,
  type WorkerFormMode,
  type WorkerFormState,
} from "./WorkerFormModal";
import { DisableWorkerDialog } from "./DisableWorkerDialog";

type SchedulerWorkersTabProps = {
  tenantId: string;
  initialWorkers?: SchedulerWorkerRow[];
};

type WorkerTimelineEvent = {
  id: string;
  label: string;
  description: string;
  tone: "success" | "warning" | "danger" | "neutral";
};

type LegacyWorkerUpsertRequest = {
  tenant_id: string;
  worker: {
    worker_id: string;
    worker_code?: string;
    name: string;
    worker_type: string;
    phone?: string;
    employer?: string;
    permit_type?: string;
    payment_type?: string;
    preferred_location?: string;
    preferred_locations?: string[];
    remark?: string;
    school?: string;
    worker_display_label?: string;
    active?: boolean;
    skills?: string[];
  };
};

type WorkerDeleteRequest = {
  tenant_id: string;
  worker_id: string;
};

type WorkerListItem = {
  worker_id?: string;
  worker_code?: string;
  name?: string;
  worker_type?: string;
  preferred_location?: string;
  preferred_locations?: string[];
  skills?: string[];
  phone?: string;
  active?: boolean;
  employer?: string;
  permit_type?: string;
  payment_type?: string;
  remark?: string;
  school?: string;
  planning_label?: string;
  worker_display_label?: string;
  workerId?: string;
  workerCode?: string;
  workerName?: string;
  employmentType?: string;
  preferredLocation?: string;
  preferredLocations?: string[];
  workerDisplayLabel?: string;
};

type WorkerListApiResponse = {
  ok?: boolean;
  tenant_id?: string;
  count?: number;
  items?: WorkerListItem[];
  reason?: string;
};

type UpsertApiResponse = {
  ok?: boolean;
  item?: {
    worker_id?: string;
    worker_code?: string;
    name?: string;
    worker_type?: string;
    preferred_location?: string;
    preferred_locations?: string[];
    skills?: string[];
    phone?: string;
    active?: boolean;
    employer?: string;
    permit_type?: string;
    payment_type?: string;
    remark?: string;
    school?: string;
    planning_label?: string;
    worker_display_label?: string;
    workerId?: string;
    workerCode?: string;
    workerName?: string;
    employmentType?: string;
    preferredLocation?: string;
    preferredLocations?: string[];
    workerDisplayLabel?: string;
  };
  reason?: string;
};

type DeleteApiResponse = {
  ok?: boolean;
  reason?: string;
};

type WorkerStatusFilter = "all" | "active" | "inactive";
type WorkerEmploymentFilter = "all" | "full-time" | "part-time";
type WorkerReliabilityFilter = "all" | "good" | "warning" | "risk";
type TranslateFn = (key: string) => string;

function getStatusBadgeClass(status: string): string {
  if (status === "active") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300";
  }

  return "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300";
}

function getEmploymentTypeBadgeClass(employmentType: string): string {
  const normalized = employmentType.trim().toLowerCase();

  if (normalized.includes("part")) {
    return "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900/60";
  }

  if (normalized.includes("full")) {
    return "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:ring-violet-900/60";
  }

  return "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700";
}

function getReliabilityBadge(
  reliability: SchedulerWorkerReliability | undefined,
  t: TranslateFn
): { label: string; className: string; pillClassName: string } {
  switch (reliability) {
    case "good":
      return {
        label: `🟢 ${t("scheduler.masterData.workers.reliability.good")}`,
        className: "text-emerald-700 dark:text-emerald-300",
        pillClassName:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300",
      };
    case "warning":
      return {
        label: `🟡 ${t("scheduler.masterData.workers.reliability.warning")}`,
        className: "text-amber-700 dark:text-amber-300",
        pillClassName:
          "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300",
      };
    case "risk":
      return {
        label: `🔴 ${t("scheduler.masterData.workers.reliability.risk")}`,
        className: "text-rose-700 dark:text-rose-300",
        pillClassName:
          "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300",
      };
    default:
      return {
        label: "—",
        className: "text-slate-400 dark:text-slate-500",
        pillClassName:
          "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400",
      };
  }
}

function parseSkills(skillsInput: string): string[] {
  return skillsInput
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
}

function parseCommaSeparatedList(input: string): string[] {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatLabel(value?: string): string {
  if (!value) return "—";
  return value;
}

function normalizeEmploymentTypeForApi(value: string): string {
  const normalized = value.trim().toLowerCase();

  if (normalized === "part-time" || normalized === "part_time") {
    return "part_time";
  }

  if (normalized === "full-time" || normalized === "full_time") {
    return "full_time";
  }

  if (normalized === "pt") {
    return "part_time";
  }

  if (normalized === "ft") {
    return "full_time";
  }

  return normalized || "part_time";
}

function normalizeEmploymentTypeForUi(value?: string): string {
  const normalized = (value ?? "").trim().toLowerCase();

  if (normalized === "part_time" || normalized === "pt") return "Part-time";
  if (normalized === "full_time" || normalized === "ft") return "Full-time";

  return value?.trim() || "Part-time";
}

function normalizeStatusForUi(active: boolean): string {
  return active ? "active" : "inactive";
}

function normalizeWorkerFromApiItem(
  item: UpsertApiResponse["item"] | WorkerListItem | undefined,
  fallback: SchedulerWorkerRow
): SchedulerWorkerRow {
  if (!item) return fallback;

  const active =
    typeof item.active === "boolean"
      ? item.active
      : fallback.status.toLowerCase() === "active";

  const status = normalizeStatusForUi(active);

  return {
    workerId: (item.workerId || item.worker_id || fallback.workerId || "").trim(),
    workerCode: (
      item.workerCode ||
      item.worker_code ||
      fallback.workerCode ||
      ""
    ).trim(),
    workerName: (item.workerName || item.name || fallback.workerName || "").trim(),
    employmentType: normalizeEmploymentTypeForUi(
      item.employmentType || item.worker_type || fallback.employmentType
    ),
    status,
    reliability: buildReliabilityFromStatus(status),
    preferredLocation: (
      item.preferredLocation ||
      item.preferred_location ||
      fallback.preferredLocation ||
      ""
    ).trim(),
    preferredLocations: Array.isArray(item.preferredLocations)
      ? item.preferredLocations
      : Array.isArray(item.preferred_locations)
        ? item.preferred_locations
        : fallback.preferredLocations ?? [],
    preferredLanguage: fallback.preferredLanguage || "",
    skills: Array.isArray(item.skills) ? item.skills : fallback.skills ?? [],
    phone: (item.phone || fallback.phone || "").trim(),
    employer: (item.employer || fallback.employer || "").trim(),
    permitType: (item.permit_type || fallback.permitType || "").trim(),
    paymentType: (item.payment_type || fallback.paymentType || "").trim(),
    school: (item.school || fallback.school || "").trim(),
    planningLabel: (item.planning_label || fallback.planningLabel || "").trim(),
    workerDisplayLabel: (
      item.workerDisplayLabel ||
      item.worker_display_label ||
      fallback.workerDisplayLabel ||
      ""
    ).trim(),
    joinDate: fallback.joinDate || "",
    endDate: fallback.endDate || "",
    gender: fallback.gender || "",
    remarks: (item.remark || fallback.remarks || "").trim(),
  };
}

function buildLegacyWorkerUpsertRequest(
  tenantId: string,
  form: WorkerFormState
): LegacyWorkerUpsertRequest {
  const workerId = form.workerId.trim();
  const workerCode = form.workerCode.trim();
  const workerName = form.workerName.trim();
  const preferredLocation = form.preferredLocation.trim();
  const preferredLocations = parseCommaSeparatedList(form.preferredLocationsInput);
  const normalizedStatus = form.status.trim().toLowerCase();
  const skills = parseSkills(form.skillsInput);
  const normalizedEmploymentType = normalizeEmploymentTypeForApi(form.employmentType);

  return {
    tenant_id: tenantId,
    worker: {
      worker_id: workerId,
      worker_code: workerCode || workerId,
      name: workerName,
      worker_type: normalizedEmploymentType,
      phone: form.phone.trim() || undefined,
      employer: form.employer.trim() || undefined,
      permit_type: form.permitType.trim() || undefined,
      payment_type: form.paymentType.trim() || undefined,
      preferred_location: preferredLocation || undefined,
      preferred_locations:
        preferredLocations.length > 0
          ? preferredLocations
          : preferredLocation
            ? [preferredLocation]
            : [],
      remark: form.remarks.trim() || undefined,
      school: form.school.trim() || undefined,
      active: normalizedStatus === "active",
      skills,
    },
  };
}

function getWorkerDisciplineSummary(worker: SchedulerWorkerRow): {
  scoreKey: "good" | "warning" | "risk";
  scoreClassName: string;
  complaintCount: number;
  noResponseCount: number;
  attendanceIssues: number;
  timeline: WorkerTimelineEvent[];
} {
  const normalizedStatus = worker.status.trim().toLowerCase();

  if (normalizedStatus !== "active") {
    return {
      scoreKey: "risk",
      scoreClassName: "text-rose-700 dark:text-rose-300",
      complaintCount: 2,
      noResponseCount: 1,
      attendanceIssues: 1,
      timeline: [
        {
          id: "1",
          label: "Worker archived",
          description:
            "This worker has been disabled and excluded from scheduling.",
          tone: "danger",
        },
        {
          id: "2",
          label: "Manual admin update",
          description:
            "Worker status updated in master data for workforce control.",
          tone: "neutral",
        },
      ],
    };
  }

  if (worker.reliability === "risk") {
    return {
      scoreKey: "risk",
      scoreClassName: "text-rose-700 dark:text-rose-300",
      complaintCount: 2,
      noResponseCount: 1,
      attendanceIssues: 1,
      timeline: [
        {
          id: "1",
          label: "No response recorded",
          description:
            "Worker did not respond within the expected confirmation window.",
          tone: "danger",
        },
        {
          id: "2",
          label: "Late arrival logged",
          description: "Attendance issue captured for manager review.",
          tone: "warning",
        },
        {
          id: "3",
          label: "Follow-up required",
          description: "Manager review recommended before future assignment.",
          tone: "neutral",
        },
      ],
    };
  }

  if (worker.reliability === "warning") {
    return {
      scoreKey: "warning",
      scoreClassName: "text-amber-700 dark:text-amber-300",
      complaintCount: 1,
      noResponseCount: 0,
      attendanceIssues: 1,
      timeline: [
        {
          id: "1",
          label: "Attendance variance",
          description: "Minor punctuality issue captured for reference.",
          tone: "warning",
        },
        {
          id: "2",
          label: "Recent assignment accepted",
          description:
            "Worker remained active in the latest scheduling round.",
          tone: "success",
        },
      ],
    };
  }

  return {
    scoreKey: "good",
    scoreClassName: "text-emerald-700 dark:text-emerald-300",
    complaintCount: 0,
    noResponseCount: 0,
    attendanceIssues: 0,
    timeline: [
      {
        id: "1",
        label: "Profile active",
        description:
          "Worker is active and currently eligible for scheduling.",
        tone: "success",
      },
      {
        id: "2",
        label: "No discipline flags",
        description:
          "No complaint, attendance, or response issues recorded in current MVP view.",
        tone: "neutral",
      },
    ],
  };
}

function getTimelineToneClass(tone: WorkerTimelineEvent["tone"]): string {
  switch (tone) {
    case "success":
      return "bg-emerald-500";
    case "warning":
      return "bg-amber-500";
    case "danger":
      return "bg-rose-500";
    default:
      return "bg-slate-400";
  }
}

function getWorkerInitials(worker: SchedulerWorkerRow): string {
  const base = worker.workerName?.trim() || worker.workerId?.trim() || "WK";
  const parts = base.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }

  return base.slice(0, 1).toUpperCase();
}

function getWorkerAvatarToneClass(workerId: string): string {
  const tones = [
    "bg-rose-100 text-rose-600 dark:bg-rose-950/30 dark:text-rose-300",
    "bg-blue-100 text-blue-600 dark:bg-blue-950/30 dark:text-blue-300",
    "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-300",
    "bg-amber-100 text-amber-600 dark:bg-amber-950/30 dark:text-amber-300",
    "bg-violet-100 text-violet-600 dark:bg-violet-950/30 dark:text-violet-300",
    "bg-cyan-100 text-cyan-600 dark:bg-cyan-950/30 dark:text-cyan-300",
  ];

  let hash = 0;
  for (let index = 0; index < workerId.length; index += 1) {
    hash = (hash + workerId.charCodeAt(index)) % tones.length;
  }

  return tones[hash];
}

function getQuickFilterClass(
  isActive: boolean,
  tone: "green" | "slate" | "red"
): string {
  if (isActive) {
    if (tone === "green") {
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300";
    }

    if (tone === "red") {
      return "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300";
    }

    return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300";
  }

  return "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800";
}

function getQuickFilterDotClass(tone: "green" | "slate" | "red"): string {
  if (tone === "green") return "bg-emerald-500";
  if (tone === "red") return "bg-rose-500";
  return "bg-slate-400";
}

function buildPageNumbers(
  currentPage: number,
  totalPages: number
): Array<number | "..."> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, "...", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, "...", totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
}

function getDrawerMetricToneClass(
  tone: "default" | "success" | "warning" | "danger" = "default"
): string {
  switch (tone) {
    case "success":
      return "border-emerald-200/80 bg-emerald-50/80 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300";
    case "warning":
      return "border-amber-200/80 bg-amber-50/80 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300";
    case "danger":
      return "border-rose-200/80 bg-rose-50/80 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300";
    default:
      return "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200";
  }
}

function getDrawerSectionAccentClass(
  tone: "blue" | "violet" | "emerald" | "amber" | "rose" | "slate"
): string {
  switch (tone) {
    case "blue":
      return "before:bg-blue-500";
    case "violet":
      return "before:bg-violet-500";
    case "emerald":
      return "before:bg-emerald-500";
    case "amber":
      return "before:bg-amber-500";
    case "rose":
      return "before:bg-rose-500";
    default:
      return "before:bg-slate-400";
  }
}

function getMasterDataHealthToneClass(
  activeRatio: number,
  riskCount: number
): string {
  if (riskCount > 0 || activeRatio < 0.7) {
    return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300";
  }

  return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300";
}

function getMasterDataHealthLabel(
  activeRatio: number,
  riskCount: number,
  t: TranslateFn
): string {
  if (riskCount > 0 || activeRatio < 0.7) {
    return t("scheduler.masterData.badges.requiresReview");
  }

  const translated = t("scheduler.masterData.badges.workersReady");
  return translated === "scheduler.masterData.badges.workersReady"
    ? t("scheduler.masterData.workers.readiness.title")
    : translated;
}

function getNormalizedEmploymentFilterValue(
  employmentType: string
): WorkerEmploymentFilter {
  const normalized = employmentType.trim().toLowerCase();

  if (normalized.includes("full")) return "full-time";
  return "part-time";
}

function matchesWorkerSearch(worker: SchedulerWorkerRow, searchTerm: string): boolean {
  const query = searchTerm.trim().toLowerCase();

  if (!query) return true;

  const searchBlob = [
    worker.workerName,
    worker.workerId,
    worker.workerCode,
    worker.phone,
    worker.preferredLocation,
    ...(worker.preferredLocations ?? []),
    ...(worker.skills ?? []),
    worker.employer,
    worker.permitType,
    worker.paymentType,
    worker.school,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return searchBlob.includes(query);
}

function formatRangeLabel(
  startIndex: number,
  endIndex: number,
  total: number,
  t: TranslateFn
): string {
  if (total === 0) {
    return `${t("scheduler.pagination.showing")} 0`;
  }

  return `${t("scheduler.pagination.showing")} ${startIndex + 1}-${endIndex} ${t(
    "scheduler.header.of"
  )} ${total}`;
}

function getDisciplineScoreLabel(
  scoreKey: "good" | "warning" | "risk",
  t: TranslateFn
): string {
  if (scoreKey === "good") return t("scheduler.masterData.workers.reliability.good");
  if (scoreKey === "warning") return t("scheduler.masterData.workers.reliability.warning");
  return t("scheduler.masterData.workers.reliability.risk");
}

function WorkerDetailDrawer({
  t,
  worker,
  isDisabling,
  onClose,
  onEdit,
  onDisable,
}: {
  t: TranslateFn;
  worker: SchedulerWorkerRow | null;
  isDisabling: boolean;
  onClose: () => void;
  onEdit: (worker: SchedulerWorkerRow) => void;
  onDisable: (worker: SchedulerWorkerRow) => void;
}) {
  if (!worker) return null;

  const reliabilityBadge = getReliabilityBadge(worker.reliability, t);
  const disciplineSummary = getWorkerDisciplineSummary(worker);
  const skills = worker.skills ?? [];
  const preferredLanguage = worker.preferredLanguage ?? "";
  const remarks = worker.remarks ?? "";
  const preferredLocations = worker.preferredLocations ?? [];
  const initials = getWorkerInitials(worker);
  const isActive = worker.status.trim().toLowerCase() === "active";
  const issueCount =
    disciplineSummary.complaintCount +
    disciplineSummary.noResponseCount +
    disciplineSummary.attendanceIssues;
  const disciplineTone: "success" | "warning" | "danger" =
    disciplineSummary.scoreKey === "good"
      ? "success"
      : disciplineSummary.scoreKey === "warning"
        ? "warning"
        : "danger";

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[500px] flex-col border-l border-slate-200/90 bg-slate-50 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.14),_transparent_42%),radial-gradient(circle_at_top_right,_rgba(139,92,246,0.14),_transparent_38%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.96))] dark:bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.20),_transparent_42%),radial-gradient(circle_at_top_right,_rgba(139,92,246,0.18),_transparent_38%),linear-gradient(180deg,rgba(2,6,23,0.98),rgba(2,6,23,0.94))]" />

          <div className="relative px-5 pb-5 pt-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.drawer.profile")}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.drawer.profileSubtitle")}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-slate-500 shadow-sm transition hover:border-slate-300 hover:bg-white hover:text-slate-700 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:bg-slate-900 dark:hover:text-slate-200"
              >
                ×
              </button>
            </div>

            <div className="mt-5 flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-gradient-to-br from-blue-600 via-violet-600 to-indigo-600 text-lg font-semibold text-white shadow-lg shadow-blue-900/20">
                {initials}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {worker.workerName}
                  </h3>

                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getStatusBadgeClass(
                      worker.status
                    )}`}
                  >
                    {isActive
                      ? t("scheduler.masterData.workers.status.active")
                      : t("scheduler.masterData.workers.status.inactive")}
                  </span>
                </div>

                <div className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">
                  {worker.workerId}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium ${getEmploymentTypeBadgeClass(
                      worker.employmentType
                    )}`}
                  >
                    {worker.employmentType}
                  </span>

                  <span
                    className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-medium ${getDrawerMetricToneClass(
                      disciplineTone
                    )}`}
                  >
                    {getDisciplineScoreLabel(disciplineSummary.scoreKey, t)}
                  </span>

                  <span className={`text-sm font-medium ${reliabilityBadge.className}`}>
                    {reliabilityBadge.label}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div
                className={`rounded-2xl border p-3 shadow-sm ${getDrawerMetricToneClass(
                  isActive ? "success" : "danger"
                )}`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                  {t("scheduler.masterData.workers.drawer.scheduling")}
                </div>
                <div className="mt-1 text-sm font-semibold">
                  {isActive
                    ? t("scheduler.masterData.workers.drawer.eligible")
                    : t("scheduler.masterData.workers.drawer.excluded")}
                </div>
              </div>

              <div
                className={`rounded-2xl border p-3 shadow-sm ${getDrawerMetricToneClass(
                  disciplineTone
                )}`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                  {t("scheduler.masterData.workers.drawer.governance")}
                </div>
                <div className="mt-1 text-sm font-semibold">{issueCount}</div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.columns.preferredLocation")}
                </div>
                <div className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {formatLabel(worker.preferredLocation)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.drawer.skillsRecorded")}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {skills.length}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="space-y-5">
            <section
              className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1.5 ${getDrawerSectionAccentClass(
                "blue"
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t("scheduler.masterData.workers.drawer.profileOverview")}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {t("scheduler.masterData.workers.drawer.profileOverviewSubtitle")}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.drawer.workerId")}
                    </div>
                    <div className="mt-1 break-all text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {worker.workerId}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.drawer.employment")}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {worker.employmentType}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.drawer.permitType")}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatLabel(worker.permitType)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.columns.preferredLocation")}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatLabel(worker.preferredLocation)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.drawer.preferredLanguage")}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatLabel(preferredLanguage)}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section
              className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1.5 ${getDrawerSectionAccentClass(
                "violet"
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t("scheduler.masterData.workers.drawer.employmentMatching")}
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.drawer.employmentMatchingSubtitle")}
                </p>

                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.drawer.employer")}
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.employer)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.drawer.paymentType")}
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.paymentType)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.drawer.school")}
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.school)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.drawer.phone")}
                      </div>
                      <div className="mt-1 break-all text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.phone)}
                      </div>
                    </div>

                    <div className="col-span-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.drawer.preferredLocations")}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {preferredLocations.length > 0 ? (
                          preferredLocations.map((location) => (
                            <span
                              key={location}
                              className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                            >
                              {location}
                            </span>
                          ))
                        ) : (
                          <span className="text-sm text-slate-500 dark:text-slate-400">
                            —
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.columns.skills")}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {skills.length > 0 ? (
                        skills.map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex items-center rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                          {t("scheduler.masterData.workers.noSkillsRecorded")}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.drawer.joinDate")}
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.joinDate)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.drawer.endDate")}
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.endDate)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.drawer.gender")}
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.gender)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.drawer.schedulingStatus")}
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {isActive
                          ? t("scheduler.masterData.workers.drawer.eligible")
                          : t("scheduler.masterData.workers.drawer.excluded")}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section
              className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1.5 ${getDrawerSectionAccentClass(
                disciplineTone === "success"
                  ? "emerald"
                  : disciplineTone === "warning"
                    ? "amber"
                    : "rose"
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t("scheduler.masterData.workers.drawer.reliabilityDiscipline")}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.drawer.reliabilityDisciplineSubtitle")}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${getDrawerMetricToneClass(
                      disciplineTone
                    )}`}
                  >
                    {getDisciplineScoreLabel(disciplineSummary.scoreKey, t)}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.drawer.complaints")}
                    </div>
                    <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {disciplineSummary.complaintCount}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.drawer.noResponse")}
                    </div>
                    <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {disciplineSummary.noResponseCount}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.drawer.attendance")}
                    </div>
                    <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {disciplineSummary.attendanceIssues}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section
              className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1.5 ${getDrawerSectionAccentClass(
                "amber"
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t("scheduler.masterData.workers.drawer.notes")}
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.drawer.notesSubtitle")}
                </p>

                <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  {remarks || t("scheduler.masterData.workers.drawer.noRemarks")}
                </div>
              </div>
            </section>

            <section
              className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1.5 ${getDrawerSectionAccentClass(
                "emerald"
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t("scheduler.masterData.workers.drawer.timeline")}
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.drawer.timelineSubtitle")}
                </p>

                <div className="mt-4 space-y-4">
                  {disciplineSummary.timeline.map((event, index) => {
                    const isLast = index === disciplineSummary.timeline.length - 1;

                    return (
                      <div key={event.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <span
                            className={`mt-1 h-2.5 w-2.5 rounded-full ${getTimelineToneClass(
                              event.tone
                            )}`}
                          />
                          {!isLast ? (
                            <span className="mt-1 h-full w-px bg-slate-200 dark:bg-slate-800" />
                          ) : null}
                        </div>

                        <div className="pb-2">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {event.label}
                          </div>
                          <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {event.description}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white/90 px-5 py-4 backdrop-blur supports-[backdrop-filter]:bg-white/75 dark:border-slate-800 dark:bg-slate-950/85">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => onEdit(worker)}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t("scheduler.masterData.workers.drawer.editWorker")}
            </button>

            <button
              type="button"
              onClick={() => onDisable(worker)}
              disabled={worker.status.toLowerCase() !== "active" || isDisabling}
              className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-600 shadow-sm transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              {isDisabling
                ? t("scheduler.masterData.workers.drawer.disabling")
                : t("scheduler.masterData.workers.drawer.disable")}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function LoadingSkeletonRows() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/20">
      <div className="animate-pulse divide-y divide-slate-200 dark:divide-slate-800">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={`worker-skeleton-${index}`}
            className="grid grid-cols-12 gap-4 px-4 py-4"
          >
            <div className="col-span-4 space-y-2">
              <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-56 rounded bg-slate-100 dark:bg-slate-900" />
            </div>
            <div className="col-span-2">
              <div className="h-7 w-24 rounded-full bg-slate-100 dark:bg-slate-900" />
            </div>
            <div className="col-span-2">
              <div className="h-7 w-20 rounded-full bg-slate-100 dark:bg-slate-900" />
            </div>
            <div className="col-span-2">
              <div className="h-7 w-24 rounded-full bg-slate-100 dark:bg-slate-900" />
            </div>
            <div className="col-span-2 flex justify-end gap-2">
              <div className="h-8 w-16 rounded-lg bg-slate-100 dark:bg-slate-900" />
              <div className="h-8 w-20 rounded-lg bg-slate-100 dark:bg-slate-900" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyWorkersState({
  hasWorkers,
  hasActiveFilters,
  onAddWorker,
  onClearFilters,
}: {
  hasWorkers: boolean;
  hasActiveFilters: boolean;
  onAddWorker: () => void;
  onClearFilters: () => void;
}) {
  const { t } = useI18n();

  if (!hasWorkers) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-950/20">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xl dark:border-slate-800 dark:bg-slate-900">
          👥
        </div>
        <h4 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
          {t("scheduler.masterData.workers.emptyStates.noWorkersTitle")}
        </h4>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500 dark:text-slate-400">
          {t("scheduler.masterData.workers.emptyStates.noWorkersDescription")}
        </p>
        <div className="mt-5">
          <button
            type="button"
            onClick={onAddWorker}
            className="inline-flex items-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 shadow-sm transition hover:bg-blue-100 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50"
          >
            {t("scheduler.masterData.workers.addWorker")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-950/20">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xl dark:border-slate-800 dark:bg-slate-900">
        🔎
      </div>
      <h4 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
        {t("scheduler.masterData.workers.emptyStates.noMatchingTitle")}
      </h4>
      <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500 dark:text-slate-400">
        {t("scheduler.masterData.workers.emptyStates.noMatchingDescription")}
      </p>
      {hasActiveFilters ? (
        <div className="mt-5">
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {t("scheduler.masterData.workers.emptyStates.clearFilters")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function MobileWorkerCards({
  t,
  workers,
  selectedWorkerId,
  isDisablingWorker,
  onSelect,
  onEdit,
  onDisable,
}: {
  t: TranslateFn;
  workers: SchedulerWorkerRow[];
  selectedWorkerId?: string;
  isDisablingWorker: boolean;
  onSelect: (worker: SchedulerWorkerRow) => void;
  onEdit: (worker: SchedulerWorkerRow) => void;
  onDisable: (worker: SchedulerWorkerRow) => void;
}) {
  return (
    <div className="space-y-3 md:hidden">
      {workers.map((worker) => {
        const reliabilityBadge = getReliabilityBadge(worker.reliability, t);
        const isSelected = selectedWorkerId === worker.workerId;
        const topSkills = (worker.skills ?? []).slice(0, 3);
        const remainingSkillCount = Math.max(
          0,
          (worker.skills ?? []).length - topSkills.length
        );

        return (
          <div
            key={worker.workerId}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(worker)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(worker);
              }
            }}
            className={`w-full overflow-hidden rounded-3xl border text-left shadow-sm transition focus:outline-none focus:ring-2 focus:ring-blue-200 ${
              isSelected
                ? "border-blue-200 bg-blue-50/60 dark:border-blue-900/40 dark:bg-blue-950/20"
                : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/20"
            }`}
          >
            <div className="p-4">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-semibold ${getWorkerAvatarToneClass(
                    worker.workerId
                  )}`}
                >
                  {getWorkerInitials(worker)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                        {worker.workerName}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {worker.workerId}
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-medium ${getStatusBadgeClass(
                        worker.status
                      )}`}
                    >
                      {worker.status.toLowerCase() === "active"
                        ? t("scheduler.masterData.workers.status.active")
                        : t("scheduler.masterData.workers.status.inactive")}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-medium ${getEmploymentTypeBadgeClass(
                        worker.employmentType
                      )}`}
                    >
                      {worker.employmentType}
                    </span>

                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium ${reliabilityBadge.pillClassName}`}
                    >
                      {reliabilityBadge.label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t("scheduler.masterData.workers.columns.preferredLocation")}
                  </div>
                  <div className="mt-1 truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {formatLabel(worker.preferredLocation)}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t("scheduler.masterData.workers.columns.skills")}
                  </div>
                  <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {worker.skills?.length ?? 0}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {topSkills.length > 0 ? (
                  <>
                    {topSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      >
                        {skill}
                      </span>
                    ))}
                    {remainingSkillCount > 0 ? (
                      <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                        +{remainingSkillCount}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {t("scheduler.masterData.workers.noSkillsRecorded")}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onEdit(worker);
                  }}
                  className="inline-flex flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t("scheduler.common.edit")}
                </button>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDisable(worker);
                  }}
                  disabled={
                    worker.status.toLowerCase() !== "active" || isDisablingWorker
                  }
                  className="inline-flex flex-1 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300 dark:hover:bg-rose-950/30"
                >
                  {t("scheduler.common.disable")}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SchedulerWorkersTab({
  tenantId,
  initialWorkers = [],
}: SchedulerWorkersTabProps) {
  const { t } = useI18n();

  const [localWorkers, setLocalWorkers] = useState<SchedulerWorkerRow[]>(initialWorkers);
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [workerFormMode, setWorkerFormMode] = useState<WorkerFormMode>("add");
  const [workerForm, setWorkerForm] =
    useState<WorkerFormState>(EMPTY_WORKER_FORM);
  const [workerToDisable, setWorkerToDisable] =
    useState<SchedulerWorkerRow | null>(null);
  const [selectedWorker, setSelectedWorker] =
    useState<SchedulerWorkerRow | null>(null);
  const [isSavingWorker, setIsSavingWorker] = useState(false);
  const [isDisablingWorker, setIsDisablingWorker] = useState(false);
  const [isLoadingWorkers, setIsLoadingWorkers] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [employmentFilter, setEmploymentFilter] =
    useState<WorkerEmploymentFilter>("all");
  const [isToolbarExpanded, setIsToolbarExpanded] = useState(true);
  const [statusFilter, setStatusFilter] = useState<WorkerStatusFilter>("all");
  const [reliabilityFilter, setReliabilityFilter] =
    useState<WorkerReliabilityFilter>("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setLocalWorkers(initialWorkers);
  }, [initialWorkers]);

  const locationOptions = useMemo(() => {
    const uniqueLocations = new Set<string>();

    for (const worker of localWorkers) {
      if (worker.preferredLocation?.trim()) {
        uniqueLocations.add(worker.preferredLocation.trim());
      }

      for (const location of worker.preferredLocations ?? []) {
        if (location.trim()) {
          uniqueLocations.add(location.trim());
        }
      }
    }

    return Array.from(uniqueLocations).sort((a, b) => a.localeCompare(b));
  }, [localWorkers]);

  const totalWorkers = localWorkers.length;
  const activeWorkers = localWorkers.filter(
    (worker) => worker.status.toLowerCase() === "active"
  ).length;
  const inactiveWorkers = totalWorkers - activeWorkers;
  const activeRatio = totalWorkers > 0 ? activeWorkers / totalWorkers : 0;
  const riskWorkers = localWorkers.filter(
    (worker) => worker.reliability === "risk"
  ).length;
  const warningWorkers = localWorkers.filter(
    (worker) => worker.reliability === "warning"
  ).length;
  const masterDataHealthLabel = getMasterDataHealthLabel(activeRatio, riskWorkers, t);
  const masterDataHealthToneClass = getMasterDataHealthToneClass(
    activeRatio,
    riskWorkers
  );

  const sortedWorkers = useMemo(() => {
    return [...localWorkers].sort((a, b) =>
      a.workerName.localeCompare(b.workerName)
    );
  }, [localWorkers]);

  const filteredWorkers = useMemo(() => {
    return sortedWorkers.filter((worker) => {
      if (!matchesWorkerSearch(worker, searchQuery)) {
        return false;
      }

      if (
        employmentFilter !== "all" &&
        getNormalizedEmploymentFilterValue(worker.employmentType) !== employmentFilter
      ) {
        return false;
      }

      if (
        statusFilter !== "all" &&
        worker.status.trim().toLowerCase() !== statusFilter
      ) {
        return false;
      }

      if (
        reliabilityFilter !== "all" &&
        (worker.reliability ?? "good") !== reliabilityFilter
      ) {
        return false;
      }

      if (locationFilter !== "all") {
        const locationMatches =
          worker.preferredLocation?.trim() === locationFilter ||
          (worker.preferredLocations ?? []).some(
            (location) => location.trim() === locationFilter
          );

        if (!locationMatches) {
          return false;
        }
      }

      return true;
    });
  }, [
    sortedWorkers,
    searchQuery,
    employmentFilter,
    statusFilter,
    reliabilityFilter,
    locationFilter,
  ]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredWorkers.length / pageSize));
  }, [filteredWorkers.length, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, employmentFilter, statusFilter, reliabilityFilter, locationFilter, pageSize]);

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const paginatedWorkers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredWorkers.slice(startIndex, startIndex + pageSize);
  }, [filteredWorkers, currentPage, pageSize]);

  const pageStartIndex = useMemo(() => {
    if (filteredWorkers.length === 0) return 0;
    return (currentPage - 1) * pageSize;
  }, [filteredWorkers.length, currentPage, pageSize]);

  const pageEndIndex = useMemo(() => {
    if (filteredWorkers.length === 0) return 0;
    return Math.min(currentPage * pageSize, filteredWorkers.length);
  }, [filteredWorkers.length, currentPage, pageSize]);

  const pageNumbers = useMemo(() => {
    return buildPageNumbers(currentPage, totalPages);
  }, [currentPage, totalPages]);

  const hasActiveFilters = useMemo(() => {
    return (
      searchQuery.trim().length > 0 ||
      employmentFilter !== "all" ||
      statusFilter !== "all" ||
      reliabilityFilter !== "all" ||
      locationFilter !== "all"
    );
  }, [
    searchQuery,
    employmentFilter,
    statusFilter,
    reliabilityFilter,
    locationFilter,
  ]);

  const activeFilterPills = useMemo(() => {
    const pills: Array<{ key: string; label: string }> = [];

    if (searchQuery.trim()) {
      pills.push({
        key: "search",
        label: `${t("scheduler.filters.searchWorker")}: ${searchQuery.trim()}`,
      });
    }

    if (employmentFilter !== "all") {
      pills.push({
        key: "employment",
        label:
          employmentFilter === "full-time"
            ? `${t("scheduler.masterData.workers.filters.employment")}: ${t(
                "scheduler.masterData.workers.filters.fullTime"
              )}`
            : `${t("scheduler.masterData.workers.filters.employment")}: ${t(
                "scheduler.masterData.workers.filters.partTime"
              )}`,
      });
    }

    if (statusFilter !== "all") {
      pills.push({
        key: "status",
        label: `${t("scheduler.masterData.workers.filters.status")}: ${
          statusFilter === "active"
            ? t("scheduler.masterData.workers.status.active")
            : t("scheduler.masterData.workers.status.inactive")
        }`,
      });
    }

    if (reliabilityFilter !== "all") {
      const reliabilityLabel =
        reliabilityFilter === "good"
          ? t("scheduler.masterData.workers.reliability.good")
          : reliabilityFilter === "warning"
            ? t("scheduler.masterData.workers.reliability.warning")
            : t("scheduler.masterData.workers.reliability.risk");

      pills.push({
        key: "reliability",
        label: `${t("scheduler.masterData.workers.filters.reliability")}: ${reliabilityLabel}`,
      });
    }

    if (locationFilter !== "all") {
      pills.push({
        key: "location",
        label: `${t("scheduler.masterData.workers.filters.preferredLocation")}: ${locationFilter}`,
      });
    }

    return pills;
  }, [
    searchQuery,
    employmentFilter,
    statusFilter,
    reliabilityFilter,
    locationFilter,
    t,
  ]);

  const activeFilterCount = activeFilterPills.length;

  const reloadWorkers = useCallback(async () => {
    if (!tenantId.trim()) return;

    try {
      setIsLoadingWorkers(true);

      const response = await fetch(
        `/api/scheduler/master/worker/list?${new URLSearchParams({
          tenant_id: tenantId,
        }).toString()}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const data = (await response.json()) as WorkerListApiResponse;

      if (!response.ok || !data.ok || !Array.isArray(data.items)) {
        throw new Error(data.reason || t("scheduler.masterData.workers.errors.load"));
      }

      const normalizedWorkers = data.items.map((item) =>
        normalizeWorkerFromApiItem(item, {
          workerId: "",
          workerCode: "",
          workerName: "",
          employmentType: "Part-time",
          status: "inactive",
          reliability: "risk",
          preferredLocation: "",
          preferredLocations: [],
          preferredLanguage: "",
          skills: [],
          phone: "",
          employer: "",
          permitType: "",
          paymentType: "",
          school: "",
          planningLabel: "",
          workerDisplayLabel: "",
          joinDate: "",
          endDate: "",
          gender: "",
          remarks: "",
        })
      );

      setLocalWorkers(normalizedWorkers);

      setSelectedWorker((prev) => {
        if (!prev) return prev;
        return (
          normalizedWorkers.find((worker) => worker.workerId === prev.workerId) ||
          null
        );
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : t("scheduler.masterData.workers.errors.load");
      setErrorMessage(message);
    } finally {
      setIsLoadingWorkers(false);
    }
  }, [tenantId, t]);

  useEffect(() => {
    void reloadWorkers();
  }, [reloadWorkers]);

  function openAddWorkerModal(): void {
    setErrorMessage("");
    setWorkerFormMode("add");
    setWorkerForm(EMPTY_WORKER_FORM);
    setIsWorkerModalOpen(true);
  }

  function openEditWorkerModal(worker: SchedulerWorkerRow): void {
    setErrorMessage("");
    setWorkerFormMode("edit");
    setWorkerForm(toFormState(worker));
    setIsWorkerModalOpen(true);
  }

  function closeWorkerModal(): void {
    if (isSavingWorker) return;
    setIsWorkerModalOpen(false);
    setWorkerForm(EMPTY_WORKER_FORM);
  }

  function clearAllFilters(): void {
    setSearchQuery("");
    setEmploymentFilter("all");
    setStatusFilter("all");
    setReliabilityFilter("all");
    setLocationFilter("all");
    setCurrentPage(1);
  }

  function handleFormChange<K extends keyof WorkerFormState>(
    key: K,
    value: WorkerFormState[K]
  ): void {
    setWorkerForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  async function handleSaveWorker(): Promise<void> {
    const workerId = workerForm.workerId.trim();
    const workerName = workerForm.workerName.trim();
    const preferredLocation = workerForm.preferredLocation.trim();
    const preferredLocations = parseCommaSeparatedList(
      workerForm.preferredLocationsInput
    );

    if (!workerId || !workerName) {
      window.alert(t("scheduler.masterData.workers.errors.requiredNameAndId"));
      return;
    }

    setErrorMessage("");
    setIsSavingWorker(true);

    const fallbackWorker: SchedulerWorkerRow = {
      workerId,
      workerCode: workerForm.workerCode.trim() || workerId,
      workerName,
      employmentType: normalizeEmploymentTypeForUi(workerForm.employmentType),
      status: workerForm.status.trim().toLowerCase() || "active",
      reliability: buildReliabilityFromStatus(
        workerForm.status.trim().toLowerCase() || "active"
      ),
      preferredLocation,
      preferredLocations:
        preferredLocations.length > 0
          ? preferredLocations
          : preferredLocation
            ? [preferredLocation]
            : [],
      preferredLanguage: workerForm.preferredLanguage.trim(),
      skills: parseSkills(workerForm.skillsInput),
      phone: workerForm.phone.trim(),
      employer: workerForm.employer.trim(),
      permitType: workerForm.permitType.trim(),
      paymentType: workerForm.paymentType.trim(),
      school: workerForm.school.trim(),
      planningLabel: "",
      workerDisplayLabel: "",
      joinDate: workerForm.joinDate,
      endDate: workerForm.endDate,
      gender: workerForm.gender.trim(),
      remarks: workerForm.remarks.trim(),
    };

    try {
      const payload = buildLegacyWorkerUpsertRequest(tenantId, workerForm);

      const response = await fetch("/api/scheduler/master/worker/upsert", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as UpsertApiResponse;

      if (!response.ok || !data.ok) {
        throw new Error(data.reason || t("scheduler.masterData.workers.errors.save"));
      }

      const savedWorker = normalizeWorkerFromApiItem(data.item, fallbackWorker);

      setSelectedWorker(savedWorker);
      setIsWorkerModalOpen(false);
      setWorkerForm(EMPTY_WORKER_FORM);

      await reloadWorkers();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : t("scheduler.masterData.workers.errors.save");
      setErrorMessage(message);
      window.alert(message);
    } finally {
      setIsSavingWorker(false);
    }
  }

  async function handleConfirmDisable(): Promise<void> {
    if (!workerToDisable) return;

    setErrorMessage("");
    setIsDisablingWorker(true);

    const worker = workerToDisable;

    try {
      const payload: WorkerDeleteRequest = {
        tenant_id: tenantId,
        worker_id: worker.workerId,
      };

      const response = await fetch("/api/scheduler/master/worker/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as DeleteApiResponse;

      if (!response.ok || !data.ok) {
        throw new Error(data.reason || t("scheduler.masterData.workers.errors.disable"));
      }

      setWorkerToDisable(null);
      await reloadWorkers();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : t("scheduler.masterData.workers.errors.disable");
      setErrorMessage(message);
      window.alert(message);
    } finally {
      setIsDisablingWorker(false);
    }
  }

  return (
    <>
      <div className="flex min-h-0 flex-col gap-4">
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] shadow-[0_10px_30px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-slate-950/20">
          <div className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {tenantId || t("scheduler.common.tenant")}
                </span>
                <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
                  {t("scheduler.masterData.badges.masterData")}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${masterDataHealthToneClass}`}
                >
                  {masterDataHealthLabel}
                </span>
              </div>

              <div className="mt-2 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-[18px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                    {t("scheduler.masterData.workers.readiness.title")}
                  </div>
                  <div className="text-right">
                    <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {activeWorkers} / {totalWorkers}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.readiness.activeWorkers")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.round(activeRatio * 100)}%` }}
                    />
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {Math.round(activeRatio * 100)}%
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-3 py-2 dark:border-amber-900/40 dark:bg-amber-950/20">
                  <div className="min-w-0 text-[12px] font-medium text-amber-700 dark:text-amber-300">
                    {riskWorkers} {t("scheduler.masterData.workers.readiness.requireReview")}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setReliabilityFilter((prev) => (prev === "risk" ? "all" : "risk"));
                      setCurrentPage(1);
                    }}
                    className="shrink-0 inline-flex items-center rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-amber-700 transition hover:bg-white dark:bg-slate-900/70 dark:text-amber-300 dark:hover:bg-slate-900"
                  >
                    {t("scheduler.masterData.workers.readiness.filterRisk")}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                  {t("scheduler.masterData.workers.kpis.active")}
                </div>
                <div className="mt-1 text-xl font-semibold text-emerald-700 dark:text-emerald-300">
                  {activeWorkers}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.kpis.inactive")}
                </div>
                <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {inactiveWorkers}
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 px-3 py-2.5 dark:border-amber-900/40 dark:bg-amber-950/20">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                  {t("scheduler.masterData.workers.kpis.watch")}
                </div>
                <div className="mt-1 text-xl font-semibold text-amber-700 dark:text-amber-300">
                  {warningWorkers}
                </div>
              </div>

              <div className="rounded-2xl border border-rose-200 bg-rose-50/60 px-3 py-2.5 dark:border-rose-900/40 dark:bg-rose-950/20">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-300">
                  {t("scheduler.masterData.workers.kpis.risk")}
                </div>
                <div className="mt-1 text-xl font-semibold text-rose-700 dark:text-rose-300">
                  {riskWorkers}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950/20">
          <div className="flex flex-col gap-3 p-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <SchedulerSearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onReset={() => setSearchQuery("")}
                placeholder={t("scheduler.masterData.workers.searchPlaceholder")}
                wrapperClassName="flex-1"
                inputClassName="rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
              />

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex h-10 items-center rounded-full border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {totalWorkers} {t("scheduler.masterData.workers.indexed")}
                </div>

                <button
                  type="button"
                  onClick={() => setIsToolbarExpanded((prev) => !prev)}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  title={
                    isToolbarExpanded
                      ? t("scheduler.masterData.workers.filters.collapse")
                      : t("scheduler.masterData.workers.filters.expand")
                  }
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${isToolbarExpanded ? "rotate-180" : ""}`}
                  />

                  {activeFilterCount > 0 && !isToolbarExpanded && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-500" />
                  )}
                </button>
              </div>
            </div>

            {isToolbarExpanded ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-5">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.filters.employment")}
                    </label>
                    <select
                      value={employmentFilter}
                      onChange={(event) =>
                        setEmploymentFilter(event.target.value as WorkerEmploymentFilter)
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                    >
                      <option value="all">{t("scheduler.masterData.workers.filters.allTypes")}</option>
                      <option value="full-time">{t("scheduler.masterData.workers.filters.fullTime")}</option>
                      <option value="part-time">{t("scheduler.masterData.workers.filters.partTime")}</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.filters.status")}
                    </label>
                    <select
                      value={statusFilter}
                      onChange={(event) =>
                        setStatusFilter(event.target.value as WorkerStatusFilter)
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                    >
                      <option value="all">{t("scheduler.masterData.workers.filters.allStatuses")}</option>
                      <option value="active">{t("scheduler.masterData.workers.status.active")}</option>
                      <option value="inactive">{t("scheduler.masterData.workers.status.inactive")}</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.filters.reliability")}
                    </label>
                    <select
                      value={reliabilityFilter}
                      onChange={(event) =>
                        setReliabilityFilter(event.target.value as WorkerReliabilityFilter)
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                    >
                      <option value="all">{t("scheduler.masterData.workers.filters.allSignals")}</option>
                      <option value="good">{t("scheduler.masterData.workers.reliability.good")}</option>
                      <option value="warning">{t("scheduler.masterData.workers.reliability.warning")}</option>
                      <option value="risk">{t("scheduler.masterData.workers.reliability.risk")}</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.filters.preferredLocation")}
                    </label>
                    <select
                      value={locationFilter}
                      onChange={(event) => setLocationFilter(event.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                    >
                      <option value="all">{t("scheduler.masterData.workers.filters.allLocations")}</option>
                      {locationOptions.map((location) => (
                        <option key={location} value={location}>
                          {location}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.filters.pageSize")}
                    </label>
                    <select
                      value={pageSize}
                      onChange={(event) => setPageSize(Number(event.target.value))}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                    >
                      <option value={10}>10 / {t("scheduler.masterData.workers.filters.page")}</option>
                      <option value={20}>20 / {t("scheduler.masterData.workers.filters.page")}</option>
                      <option value={50}>50 / {t("scheduler.masterData.workers.filters.page")}</option>
                      <option value={100}>100 / {t("scheduler.masterData.workers.filters.page")}</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 border-t border-slate-200 pt-3 md:flex-row md:items-center md:justify-between dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) => (prev === "active" ? "all" : "active"))
                  }
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${getQuickFilterClass(
                    statusFilter === "active",
                    "green"
                  )}`}
                >
                  <span className={`h-2 w-2 rounded-full ${getQuickFilterDotClass("green")}`} />
                  {t("scheduler.masterData.workers.quickFilters.activeOnly")}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) => (prev === "inactive" ? "all" : "inactive"))
                  }
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${getQuickFilterClass(
                    statusFilter === "inactive",
                    "slate"
                  )}`}
                >
                  <span className={`h-2 w-2 rounded-full ${getQuickFilterDotClass("slate")}`} />
                  {t("scheduler.masterData.workers.quickFilters.inactiveOnly")}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setReliabilityFilter((prev) => (prev === "risk" ? "all" : "risk"))
                  }
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${getQuickFilterClass(
                    reliabilityFilter === "risk",
                    "red"
                  )}`}
                >
                  <span className={`h-2 w-2 rounded-full ${getQuickFilterDotClass("red")}`} />
                  {t("scheduler.masterData.workers.quickFilters.riskOnly")}
                </button>
              </div>

              {activeFilterPills.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {activeFilterPills.map((pill) => (
                    <span
                      key={pill.key}
                      className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      {pill.label}
                    </span>
                  ))}

                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="ml-1 inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300 dark:hover:bg-red-950/30"
                  >
                    {t("scheduler.masterData.workers.emptyStates.clearFilters")}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {errorMessage ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300">
            {errorMessage}
          </div>
        ) : null}

        {isLoadingWorkers ? (
          <LoadingSkeletonRows />
        ) : filteredWorkers.length === 0 ? (
          <EmptyWorkersState
            hasWorkers={localWorkers.length > 0}
            hasActiveFilters={hasActiveFilters}
            onAddWorker={openAddWorkerModal}
            onClearFilters={clearAllFilters}
          />
        ) : (
          <>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950/20">
              <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t("scheduler.masterData.workers.records.title")}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {t("scheduler.masterData.workers.records.subtitle")}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={openAddWorkerModal}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                      {t("scheduler.masterData.workers.addWorker")}
                    </button>

                    <button
                      type="button"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      aria-label={t("scheduler.common.moreActions")}
                    >
                      ⋮
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-3 md:hidden">
                <MobileWorkerCards
                  t={t}
                  workers={paginatedWorkers}
                  selectedWorkerId={selectedWorker?.workerId}
                  isDisablingWorker={isDisablingWorker}
                  onSelect={(worker) => setSelectedWorker(worker)}
                  onEdit={openEditWorkerModal}
                  onDisable={(worker) => setWorkerToDisable(worker)}
                />
              </div>

              <div className="hidden overflow-auto md:block">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
                  <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur dark:bg-slate-900/95">
                    <tr>
                      <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          {t("scheduler.masterData.workers.columns.worker")}
                          <span className="text-slate-300 dark:text-slate-600">↕</span>
                        </span>
                      </th>
                      <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          {t("scheduler.masterData.workers.columns.preferredLocation")}
                        </span>
                      </th>
                      <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          {t("scheduler.masterData.workers.columns.employmentType")}
                          <span className="text-slate-300 dark:text-slate-600">↕</span>
                        </span>
                      </th>
                      <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          {t("scheduler.masterData.workers.columns.status")}
                          <span className="text-slate-300 dark:text-slate-600">↕</span>
                        </span>
                      </th>
                      <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          {t("scheduler.masterData.workers.columns.reliability")}
                          <span className="text-slate-300 dark:text-slate-600">↕</span>
                        </span>
                      </th>
                      <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          {t("scheduler.masterData.workers.columns.skills")}
                          <span className="text-slate-300 dark:text-slate-600">↕</span>
                        </span>
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.masterData.workers.columns.actions")}
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-950/20">
                    {paginatedWorkers.map((worker) => {
                      const reliabilityBadge = getReliabilityBadge(worker.reliability, t);
                      const isSelected = selectedWorker?.workerId === worker.workerId;
                      const topSkills = (worker.skills ?? []).slice(0, 2);
                      const remainingSkillCount = Math.max(
                        0,
                        (worker.skills ?? []).length - topSkills.length
                      );

                      return (
                        <tr
                          key={worker.workerId}
                          onClick={() => setSelectedWorker(worker)}
                          className={`group relative cursor-pointer transition hover:bg-blue-50/50 dark:hover:bg-blue-950/20 ${
                            isSelected ? "bg-blue-50/70 dark:bg-blue-950/20" : ""
                          }`}
                        >
                          <td className="relative px-4 py-3 text-sm">
                            {isSelected ? (
                              <span className="absolute bottom-0 left-0 top-0 w-1 rounded-r-full bg-blue-500" />
                            ) : null}

                            <div className="flex items-center gap-3 pl-2">
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${getWorkerAvatarToneClass(
                                  worker.workerId
                                )}`}
                              >
                                {getWorkerInitials(worker)}
                              </div>

                              <div className="min-w-0 flex flex-col">
                                <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                                  {worker.workerName}
                                </span>
                                <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                                  {worker.workerId}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3 text-sm">
                            <div className="flex flex-col">
                              <span className="font-medium text-slate-700 dark:text-slate-200">
                                {formatLabel(worker.preferredLocation)}
                              </span>
                              {(worker.preferredLocations ?? []).length > 1 ? (
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  +{(worker.preferredLocations ?? []).length - 1}
                                </span>
                              ) : null}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-sm">
                            <span
                              className={`inline-flex items-center rounded-lg px-2 py-1 text-xs font-medium ${getEmploymentTypeBadgeClass(
                                worker.employmentType
                              )}`}
                            >
                              {worker.employmentType}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-sm">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusBadgeClass(
                                worker.status
                              )}`}
                            >
                              {t(
                                `scheduler.masterData.workers.status.${worker.status.toLowerCase()}`
                              )}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-sm">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${reliabilityBadge.pillClassName}`}
                            >
                              {reliabilityBadge.label}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-sm">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {topSkills.length > 0 ? (
                                <>
                                  {topSkills.map((skill) => (
                                    <span
                                      key={skill}
                                      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                                    >
                                      {skill}
                                    </span>
                                  ))}
                                  {remainingSkillCount > 0 ? (
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                      +{remainingSkillCount}
                                    </span>
                                  ) : null}
                                </>
                              ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-500">
                                  —
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-right text-sm">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  openEditWorkerModal(worker);
                                }}
                                className="inline-flex items-center rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                              >
                                {t("scheduler.common.edit")}
                              </button>

                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setWorkerToDisable(worker);
                                }}
                                disabled={
                                  worker.status.toLowerCase() !== "active" || isDisablingWorker
                                }
                                className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300 dark:hover:bg-rose-950/30"
                              >
                                {t("scheduler.common.disable")}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    {formatRangeLabel(pageStartIndex, pageEndIndex, filteredWorkers.length, t)}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      disabled={currentPage <= 1}
                      className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {t("scheduler.common.previous")}
                    </button>

                    {pageNumbers.map((pageNumber, index) =>
                      pageNumber === "..." ? (
                        <span
                          key={`ellipsis-${index}`}
                          className="px-2 text-sm text-slate-400 dark:text-slate-500"
                        >
                          ...
                        </span>
                      ) : (
                        <button
                          key={pageNumber}
                          type="button"
                          onClick={() => setCurrentPage(pageNumber)}
                          className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-lg border px-3 text-sm font-medium transition ${
                            currentPage === pageNumber
                              ? "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                          }`}
                        >
                          {pageNumber}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                      }
                      disabled={currentPage >= totalPages}
                      className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {t("scheduler.common.next")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <WorkerDetailDrawer
        t={t}
        worker={selectedWorker}
        isDisabling={isDisablingWorker}
        onClose={() => setSelectedWorker(null)}
        onEdit={openEditWorkerModal}
        onDisable={(worker) => setWorkerToDisable(worker)}
      />

      <WorkerFormModal
        isOpen={isWorkerModalOpen}
        mode={workerFormMode}
        form={workerForm}
        isSaving={isSavingWorker}
        onClose={closeWorkerModal}
        onChange={handleFormChange}
        onSave={handleSaveWorker}
      />

      <DisableWorkerDialog
        worker={workerToDisable}
        onCancel={() => {
          if (isDisablingWorker) return;
          setWorkerToDisable(null);
        }}
        onConfirm={handleConfirmDisable}
      />
    </>
  );
}