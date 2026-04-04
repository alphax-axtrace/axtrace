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

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI-first with real persistence
   - additive-only enhancement
   - summary table + richer detail drawer pattern
   - keep current visual language while enabling true CRUD behavior
   - source of truth = worker list API, not local optimistic-only state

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
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  WorkerFormModal,
  type SchedulerWorkerReliability,
  type SchedulerWorkerRow,
  type WorkerFormMode,
  type WorkerFormState,
  EMPTY_WORKER_FORM,
  buildReliabilityFromStatus,
  toFormState,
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
  reliability?: SchedulerWorkerReliability
): { label: string; className: string } {
  switch (reliability) {
    case "good":
      return {
        label: "🟢 Reliable",
        className: "text-emerald-700 dark:text-emerald-300",
      };
    case "warning":
      return {
        label: "🟡 Watch",
        className: "text-amber-700 dark:text-amber-300",
      };
    case "risk":
      return {
        label: "🔴 Risk",
        className: "text-rose-700 dark:text-rose-300",
      };
    default:
      return {
        label: "—",
        className: "text-slate-400 dark:text-slate-500",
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

function getWorkerDisciplineSummary(
  worker: SchedulerWorkerRow
): {
  scoreLabel: string;
  scoreClassName: string;
  complaintCount: number;
  noResponseCount: number;
  attendanceIssues: number;
  timeline: WorkerTimelineEvent[];
} {
  const normalizedStatus = worker.status.trim().toLowerCase();

  if (normalizedStatus !== "active") {
    return {
      scoreLabel: "At Risk",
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
      scoreLabel: "At Risk",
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
      scoreLabel: "Watch List",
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
    scoreLabel: "Stable",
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

  return base.slice(0, 2).toUpperCase();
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

function WorkerDetailDrawer({
  worker,
  isDisabling,
  onClose,
  onEdit,
  onDisable,
}: {
  worker: SchedulerWorkerRow | null;
  isDisabling: boolean;
  onClose: () => void;
  onEdit: (worker: SchedulerWorkerRow) => void;
  onDisable: (worker: SchedulerWorkerRow) => void;
}) {
  if (!worker) return null;

  const reliabilityBadge = getReliabilityBadge(worker.reliability);
  const disciplineSummary = getWorkerDisciplineSummary(worker);
  const skills = worker.skills ?? [];
  const preferredLanguage = worker.preferredLanguage ?? "";
  const remarks = worker.remarks ?? "";
  const preferredLocations = worker.preferredLocations ?? [];
  const initials = getWorkerInitials(worker);
  const isActive = worker.status.trim().toLowerCase() === "active";
  const disciplineTone: "success" | "warning" | "danger" =
    disciplineSummary.scoreLabel === "Stable"
      ? "success"
      : disciplineSummary.scoreLabel === "Watch List"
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
                  Worker Profile
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Structured worker detail view for workforce governance.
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
                    {isActive ? "Active" : "Inactive"}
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
                    {disciplineSummary.scoreLabel}
                  </span>

                  <span className={`text-sm font-medium ${reliabilityBadge.className}`}>
                    {reliabilityBadge.label}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div
                className={`rounded-2xl border p-3 shadow-sm ${getDrawerMetricToneClass(
                  isActive ? "success" : "danger"
                )}`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                  Scheduling
                </div>
                <div className="mt-1 text-sm font-semibold">
                  {isActive ? "Eligible for scheduling" : "Excluded from scheduling"}
                </div>
              </div>

              <div
                className={`rounded-2xl border p-3 shadow-sm ${getDrawerMetricToneClass(
                  disciplineTone
                )}`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                  Governance
                </div>
                <div className="mt-1 text-sm font-semibold">
                  {disciplineSummary.complaintCount +
                    disciplineSummary.noResponseCount +
                    disciplineSummary.attendanceIssues}{" "}
                  tracked issue
                  {disciplineSummary.complaintCount +
                    disciplineSummary.noResponseCount +
                    disciplineSummary.attendanceIssues ===
                    1
                    ? ""
                    : "s"}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Primary Location
                </div>
                <div className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {formatLabel(worker.preferredLocation)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Skills Recorded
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
                    Profile Overview
                  </h4>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Core worker identity and manager-facing reference fields.
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Worker ID
                    </div>
                    <div className="mt-1 break-all text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {worker.workerId}
                    </div>
                  </div>

                  {/* <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Worker Code
                    </div>
                    <div className="mt-1 break-all text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatLabel(worker.workerCode)}
                    </div>
                  </div> */}

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Employment
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {worker.employmentType}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Permit Type
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatLabel(worker.permitType)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Preferred Location
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatLabel(worker.preferredLocation)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Preferred Language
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
                  Employment & Matching
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Attributes used for placement, admin review, and worker matching.
                </p>

                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Employer
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.employer)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Payment Type
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.paymentType)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        School
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.school)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Phone
                      </div>
                      <div className="mt-1 break-all text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.phone)}
                      </div>
                    </div>

                    <div className="col-span-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Preferred Locations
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
                      Skills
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
                          No skills recorded
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Join Date
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.joinDate)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        End Date
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.endDate)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Gender
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.gender)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Scheduling Status
                      </div>
                      <div className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                        {isActive
                          ? "Eligible for scheduling"
                          : "Excluded from scheduling"}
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
                      Reliability & Discipline
                    </h4>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Governance summary for workforce control and review.
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${getDrawerMetricToneClass(
                      disciplineTone
                    )}`}
                  >
                    {disciplineSummary.scoreLabel}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Complaints
                    </div>
                    <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {disciplineSummary.complaintCount}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      No Response
                    </div>
                    <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {disciplineSummary.noResponseCount}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Attendance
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
                  Notes
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Manager remarks and contextual notes for workforce handling.
                </p>

                <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  {remarks || "No manager remarks recorded."}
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
                  Activity Timeline
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Recent worker governance signals for quick manager review.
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
              Edit Worker
            </button>

            <button
              type="button"
              onClick={() => onDisable(worker)}
              disabled={worker.status.toLowerCase() !== "active" || isDisabling}
              className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-600 shadow-sm transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              {isDisabling ? "Disabling..." : "Disable"}
            </button>
          </div>
        </div>
      </aside>
    </>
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

  useEffect(() => {
    setLocalWorkers(initialWorkers);
  }, [initialWorkers]);

  const sortedWorkers = useMemo(() => {
    return [...localWorkers].sort((a, b) =>
      a.workerName.localeCompare(b.workerName)
    );
  }, [localWorkers]);

  async function reloadWorkers(): Promise<void> {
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
        throw new Error(data.reason || "Failed to load workers.");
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
        error instanceof Error ? error.message : "Failed to load workers.";
      setErrorMessage(message);
    } finally {
      setIsLoadingWorkers(false);
    }
  }

  useEffect(() => {
    void reloadWorkers();
  }, [tenantId]);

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
      window.alert("Worker Name and Worker ID are required.");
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
        throw new Error(data.reason || "Failed to save worker.");
      }

      const savedWorker = normalizeWorkerFromApiItem(data.item, fallbackWorker);

      setSelectedWorker(savedWorker);
      setIsWorkerModalOpen(false);
      setWorkerForm(EMPTY_WORKER_FORM);

      await reloadWorkers();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to save worker.";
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
        throw new Error(data.reason || "Failed to disable worker.");
      }

      setWorkerToDisable(null);
      await reloadWorkers();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to disable worker.";
      setErrorMessage(message);
      window.alert(message);
    } finally {
      setIsDisablingWorker(false);
    }
  }

  return (
    <>
      <div className="flex min-h-0 flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t("scheduler.masterData.workers.title")}
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t("scheduler.masterData.workers.subtitle")}
            </p>
          </div>

          <button
            type="button"
            onClick={openAddWorkerModal}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {t("scheduler.masterData.workers.addWorker")}
          </button>
        </div>

        {isLoadingWorkers ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            Loading workers...
          </div>
        ) : null}

        {errorMessage ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300">
            {errorMessage}
          </div>
        ) : null}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/20">
          <div className="overflow-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
              <thead className="bg-slate-50/80 dark:bg-slate-900/80">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t("scheduler.masterData.workers.columns.workerName")}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t("scheduler.masterData.workers.columns.employmentType")}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t("scheduler.masterData.workers.columns.status")}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Reliability
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-950/20">
                {sortedWorkers.map((worker) => {
                  const reliabilityBadge = getReliabilityBadge(worker.reliability);
                  const isSelected = selectedWorker?.workerId === worker.workerId;

                  return (
                    <tr
                      key={worker.workerId}
                      onClick={() => setSelectedWorker(worker)}
                      className={`group cursor-pointer transition hover:bg-blue-50/60 dark:hover:bg-blue-950/20 ${isSelected ? "bg-blue-50/70 dark:bg-blue-950/20" : ""
                        }`}
                    >
                      <td className="px-4 py-3 text-sm">
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {worker.workerName}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {worker.workerId}
                          </span>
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
                        <span className={`font-medium ${reliabilityBadge.className}`}>
                          {reliabilityBadge.label}
                        </span>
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
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setWorkerToDisable(worker);
                            }}
                            disabled={
                              worker.status.toLowerCase() !== "active" ||
                              isDisablingWorker
                            }
                            className="inline-flex items-center rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/40 dark:text-rose-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
                          >
                            Disable
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {sortedWorkers.length === 0 && !isLoadingWorkers ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <span>{t("scheduler.masterData.workers.empty")}</span>
                        <button
                          type="button"
                          onClick={openAddWorkerModal}
                          className="text-sm font-medium text-blue-600 transition hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          {t("scheduler.masterData.workers.addWorker")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <WorkerDetailDrawer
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