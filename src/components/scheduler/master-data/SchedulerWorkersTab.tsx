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
   - compact workspace-aligned wow-ui hierarchy
   - reduce repeated context and repeated metrics

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-09
   - ✅ FIX: remove remaining i18n leaks in toolbar, cards, table, empty states, and drawer
   - ✅ KEEP: existing logic intact

   2026-04-11
   - ✅ REFINE: replace heavy hero card with compact workspace strip
   - ✅ REMOVE: repeated readiness / KPI / review messaging
   - ✅ REFINE: unify search, filters, and quick filters into a single control surface
   - ✅ REFINE: simplify worker records header to reduce repeated explanatory copy
   ====================================================================== */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Ban, ChevronDown, Pencil, RotateCcw } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import SchedulerSearchBar from "@/components/scheduler/ui/SchedulerSearchBar";
import {
  buildReliabilityFromStatus,
  type SchedulerWorkerReliability,
  type SchedulerWorkerRow,
  type WorkerFormState,
} from "./WorkerFormModal";
import type { WorkerMasterActionController } from "@/components/scheduler/shared/workerMasterActionController";
import { WorkerMdmDesktopTable } from "./WorkerMdmDesktopTable";
import type { FixedAssignmentSlot } from "./workerFixedAssignmentTypes";
import { buildWorkerMasterActions } from "@/components/scheduler/workspace/utils/workerMasterActions";

type RestaurantShiftOption = {
  startTime?: string;
  endTime?: string;
  start_time?: string;
  end_time?: string;
  operating_start_time?: string;
  operating_end_time?: string;
  required_skill?: string;
  skill?: string;
  label?: string;
  required_workers?: string;
};

type RestaurantOptionItem = {
  restaurant_id: string;
  name: string;
  active?: boolean;

  shifts?: RestaurantShiftOption[];
  coverage_requirements?: RestaurantShiftOption[];
  operating_slots?: RestaurantShiftOption[];
};

type SchedulerWorkersTabProps = {
  tenantId: string;
  initialWorkers?: SchedulerWorkerRow[];
  restaurants?: RestaurantOptionItem[];
  refreshSeq?: number;
  onViewWorkerProfile?: (workerId: string) => void;
  workerActionController: WorkerMasterActionController;
};
type WorkerAvailabilityEntry = {
  date: string;
  availability_mode: string;
  start_time?: string;
  end_time?: string;
  note?: string;
};

type WorkerAvailabilityRecord = {
  tenant?: string;
  worker_id?: string;
  worker_name?: string;
  employment_type?: string;
  week_start?: string;
  entries?: WorkerAvailabilityEntry[];
  submitted_at?: string | null;
  updated_at?: string | null;
  source?: string | null;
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
    address?: string;
    referral?: string;
    pay_type?: string;
    hourly_rate?: number;
    daily_rate?: number;
    monthly_salary?: number;
    annual_leave_entitlement_days?: number;
    medical_leave_entitlement_days?: number;
    salary_effective_date?: string;
    gender?: string;
    preferred_language?: string;
    join_date?: string;
    end_date?: string;
    preferred_location?: string;
    preferred_locations?: string[];
    remark?: string;
    school?: string;
    worker_display_label?: string;
    active?: boolean;
    skills?: string[];
    assignment_mode?: string;
    working_package?: string;
    fixed_assignment_slots?: FixedAssignmentSlot[];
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
  address?: string;
  referral?: string;
  pay_type?: string;
  hourly_rate?: number;
  daily_rate?: number;
  monthly_salary?: number;
  annual_leave_entitlement_days?: number;
  medical_leave_entitlement_days?: number;
  salary_effective_date?: string;
  payType?: string;
  hourlyRate?: number;
  dailyRate?: number;
  monthlySalary?: number;
  annualLeaveEntitlementDays?: number;
  medicalLeaveEntitlementDays?: number;
  salaryEffectiveDate?: string;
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
  gender?: string;
  preferred_language?: string;
  preferredLanguage?: string;
  join_date?: string;
  joinDate?: string;
  end_date?: string;
  endDate?: string;
  assignment_mode?: string;
  working_package?: string;
  assignmentMode?: string;
  workingPackage?: string;
  fixed_assignment_slots?: FixedAssignmentSlot[];
  fixedAssignmentSlots?: FixedAssignmentSlot[];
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
    address?: string;
    referral?: string;
    pay_type?: string;
    hourly_rate?: number;
    daily_rate?: number;
    monthly_salary?: number;
    annual_leave_entitlement_days?: number;
    medical_leave_entitlement_days?: number;
    salary_effective_date?: string;
    payType?: string;
    hourlyRate?: number;
    dailyRate?: number;
    monthlySalary?: number;
    annualLeaveEntitlementDays?: number;
    medicalLeaveEntitlementDays?: number;
    salaryEffectiveDate?: string;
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
    preferred_language?: string;
    preferredLanguage?: string;
    join_date?: string;
    joinDate?: string;
    end_date?: string;
    endDate?: string;
    gender?: string;
    assignment_mode?: string;
    working_package?: string;
    assignmentMode?: string;
    workingPackage?: string;

    fixed_assignment_slots?: FixedAssignmentSlot[];
    fixedAssignmentSlots?: FixedAssignmentSlot[];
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
  t: TranslateFn,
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

function parseOptionalNumberInput(value: string): number | undefined {
  const trimmed = value.trim();

  if (!trimmed) {
    return undefined;
  }

  const parsed = Number(trimmed);

  return Number.isFinite(parsed) ? parsed : undefined;
}

function formatLabel(value?: string): string {
  if (!value) return "—";
  return value;
}

function formatMoneyValue(value?: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }

  return `$${value.toFixed(2)}`;
}

function formatNumberValue(value?: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }

  return String(value);
}

function formatAvailabilityDate(date: string): {
  weekday: string;
  dayMonth: string;
} {
  const localDate = new Date(`${date}T00:00:00`);

  return {
    weekday: localDate.toLocaleDateString("en-SG", { weekday: "short" }),
    dayMonth: localDate.toLocaleDateString("en-SG", {
      day: "numeric",
      month: "short",
    }),
  };
}

function formatTime12h(value?: string): string {
  if (!value) {
    return "--";
  }

  const [hourText = "0", minute = "00"] = value.split(":");

  const hour = Number(hourText);

  if (Number.isNaN(hour)) {
    return value;
  }

  const suffix = hour >= 12 ? "PM" : "AM";

  const normalizedHour = hour % 12 || 12;

  return `${normalizedHour}:${minute} ${suffix}`;
}

function formatAvailabilitySummary(entry: WorkerAvailabilityEntry): string {
  if (entry.availability_mode === "ALL_DAY") {
    return "Full Day";
  }

  if (entry.availability_mode === "OFF") {
    return "OFF";
  }

  if (entry.availability_mode === "UNAVAILABLE") {
    return "Unavailable";
  }

  if (entry.availability_mode === "AFTER") {
    return `After ${formatTime12h(entry.start_time)}`;
  }

  if (entry.availability_mode === "BEFORE") {
    return `Before ${formatTime12h(entry.end_time)}`;
  }

  if (entry.availability_mode === "BETWEEN") {
    return `${formatTime12h(entry.start_time)} – ${formatTime12h(entry.end_time)}`;
  }

  return entry.availability_mode.replaceAll("_", " ");
}
function getNextWeekStart(): string {
  const now = new Date();
  const day = now.getDay();
  const diffToThisMonday = day === 0 ? -6 : 1 - day;

  const nextMonday = new Date(now);
  nextMonday.setDate(now.getDate() + diffToThisMonday + 7);

  const year = nextMonday.getFullYear();
  const month = String(nextMonday.getMonth() + 1).padStart(2, "0");
  const date = String(nextMonday.getDate()).padStart(2, "0");

  return `${year}-${month}-${date}`;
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
  fallback: SchedulerWorkerRow,
): SchedulerWorkerRow {
  if (!item) return fallback;

  const active =
    typeof item.active === "boolean"
      ? item.active
      : fallback.status.toLowerCase() === "active";

  const status = normalizeStatusForUi(active);

  return {
    workerId: (
      item.workerId ||
      item.worker_id ||
      fallback.workerId ||
      ""
    ).trim(),
    workerCode: (
      item.workerCode ||
      item.worker_code ||
      fallback.workerCode ||
      ""
    ).trim(),
    workerName: (
      item.workerName ||
      item.name ||
      fallback.workerName ||
      ""
    ).trim(),
    employmentType: normalizeEmploymentTypeForUi(
      item.employmentType || item.worker_type || fallback.employmentType,
    ),
    assignmentMode: (item.assignmentMode ||
      item.assignment_mode ||
      fallback.assignmentMode ||
      "FIXED") as "FIXED" | "FLOATER",

    workingPackage: (item.workingPackage ||
      item.working_package ||
      fallback.workingPackage ||
      "5_DAY") as "4_DAY" | "5_DAY" | "6_DAY",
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
        : (fallback.preferredLocations ?? []),
    preferredLanguage: (
      item.preferredLanguage ||
      item.preferred_language ||
      fallback.preferredLanguage ||
      ""
    ).trim(),
    skills: Array.isArray(item.skills) ? item.skills : (fallback.skills ?? []),
    phone: (item.phone || fallback.phone || "").trim(),
    employer: (item.employer || fallback.employer || "").trim(),
    permitType: (item.permit_type || fallback.permitType || "").trim(),
    paymentType: (item.payment_type || fallback.paymentType || "").trim(),
    address: (item.address || fallback.address || "").trim(),
    referral: (item.referral || fallback.referral || "").trim(),
    payType: (item.payType || item.pay_type || fallback.payType || "").trim(),

    hourlyRate: item.hourlyRate ?? item.hourly_rate ?? fallback.hourlyRate,

    dailyRate: item.dailyRate ?? item.daily_rate ?? fallback.dailyRate,

    monthlySalary:
      item.monthlySalary ?? item.monthly_salary ?? fallback.monthlySalary,

    annualLeaveEntitlementDays:
      item.annualLeaveEntitlementDays ??
      item.annual_leave_entitlement_days ??
      fallback.annualLeaveEntitlementDays,

    medicalLeaveEntitlementDays:
      item.medicalLeaveEntitlementDays ??
      item.medical_leave_entitlement_days ??
      fallback.medicalLeaveEntitlementDays,

    salaryEffectiveDate: (
      item.salaryEffectiveDate ||
      item.salary_effective_date ||
      fallback.salaryEffectiveDate ||
      ""
    ).trim(),

    school: (item.school || fallback.school || "").trim(),
    planningLabel: (item.planning_label || fallback.planningLabel || "").trim(),
    workerDisplayLabel: (
      item.workerDisplayLabel ||
      item.worker_display_label ||
      fallback.workerDisplayLabel ||
      ""
    ).trim(),
    joinDate: (
      item.joinDate ||
      item.join_date ||
      fallback.joinDate ||
      ""
    ).trim(),

    endDate: (item.endDate || item.end_date || fallback.endDate || "").trim(),

    gender: (item.gender || fallback.gender || "").trim(),

    fixedAssignmentSlots:
      item.fixedAssignmentSlots ??
      item.fixed_assignment_slots ??
      fallback.fixedAssignmentSlots ??
      [],

    remarks: (item.remark || fallback.remarks || "").trim(),
  };
}

function buildLegacyWorkerUpsertRequest(
  tenantId: string,
  form: WorkerFormState,
): LegacyWorkerUpsertRequest {
  const workerId = form.workerId.trim();
  const workerCode = form.workerCode.trim();
  const workerName = form.workerName.trim();
  const preferredLocation = form.preferredLocation.trim();
  const preferredLocations = parseCommaSeparatedList(
    form.preferredLocationsInput,
  );
  const normalizedStatus = form.status.trim().toLowerCase();
  const skills = parseSkills(form.skillsInput);
  const normalizedEmploymentType = normalizeEmploymentTypeForApi(
    form.employmentType,
  );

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
      address: form.address.trim() || undefined,
      referral: form.referral.trim() || undefined,
      pay_type: form.payType.trim() || undefined,
      hourly_rate: parseOptionalNumberInput(form.hourlyRate),
      daily_rate: parseOptionalNumberInput(form.dailyRate),
      monthly_salary: parseOptionalNumberInput(form.monthlySalary),
      annual_leave_entitlement_days: parseOptionalNumberInput(
        form.annualLeaveEntitlementDays,
      ),
      medical_leave_entitlement_days: parseOptionalNumberInput(
        form.medicalLeaveEntitlementDays,
      ),
      salary_effective_date: form.salaryEffectiveDate.trim() || undefined,

      gender: form.gender.trim() || undefined,
      preferred_language: form.preferredLanguage.trim() || undefined,
      join_date: form.joinDate || undefined,
      end_date: form.endDate || undefined,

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
      assignment_mode: form.assignmentMode || undefined,
      working_package: form.workingPackage || undefined,
      fixed_assignment_slots: form.fixedAssignmentSlots,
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
          description: "Worker remained active in the latest scheduling round.",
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
        description: "Worker is active and currently eligible for scheduling.",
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
  tone: "green" | "slate" | "red",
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

function getDrawerMetricToneClass(
  tone: "default" | "success" | "warning" | "danger" = "default",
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
  tone: "blue" | "violet" | "emerald" | "amber" | "rose" | "slate",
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

function getNormalizedEmploymentFilterValue(
  employmentType: string,
): WorkerEmploymentFilter {
  const normalized = employmentType.trim().toLowerCase();

  if (normalized.includes("full")) return "full-time";
  return "part-time";
}

function matchesWorkerSearch(
  worker: SchedulerWorkerRow,
  searchTerm: string,
): boolean {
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
    worker.address,
    worker.referral,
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
  t: TranslateFn,
): string {
  if (total === 0) {
    return `${t("scheduler.pagination.showing")} 0`;
  }

  return `${t("scheduler.pagination.showing")} ${startIndex + 1}-${endIndex} ${t(
    "scheduler.header.of",
  )} ${total}`;
}

function getDisciplineScoreLabel(
  scoreKey: "good" | "warning" | "risk",
  t: TranslateFn,
): string {
  if (scoreKey === "good")
    return t("scheduler.masterData.workers.reliability.good");
  if (scoreKey === "warning")
    return t("scheduler.masterData.workers.reliability.warning");
  return t("scheduler.masterData.workers.reliability.risk");
}

function WorkerDetailDrawer({
  t,
  worker,
  availability,
  isLoadingAvailability,
  isDisabling,
  onClose,
  onEdit,
  onDisable,
}: {
  t: TranslateFn;
  worker: SchedulerWorkerRow | null;
  availability: WorkerAvailabilityRecord | null;
  isLoadingAvailability: boolean;
  isDisabling: boolean;
  onClose: () => void;
  onEdit: (worker: SchedulerWorkerRow) => void;
  onDisable: (worker: SchedulerWorkerRow) => Promise<void> | void;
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
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <h3 className="truncate text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {worker.workerName}
                  </h3>

                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getStatusBadgeClass(
                      worker.status,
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
                      worker.employmentType,
                    )}`}
                  >
                    {worker.employmentType}
                  </span>

                  <span
                    className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-medium ${getDrawerMetricToneClass(
                      disciplineTone,
                    )}`}
                  >
                    {getDisciplineScoreLabel(disciplineSummary.scoreKey, t)}
                  </span>

                  <span
                    className={`text-sm font-medium ${reliabilityBadge.className}`}
                  >
                    {reliabilityBadge.label}
                  </span>
                </div>
              </div>
            </div>

            <section
              className={`mt-4 relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1.5 ${getDrawerSectionAccentClass(
                "emerald",
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t("scheduler.masterData.workers.drawer.availability")}
                </h4>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t(
                    "scheduler.masterData.workers.drawer.availabilitySubtitle",
                  )}
                </p>

                <div className="mt-4 space-y-2">
                  {isLoadingAvailability ? (
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      {t(
                        "scheduler.masterData.workers.drawer.loadingAvailability",
                      )}
                    </div>
                  ) : availability?.entries?.length ? (
                    availability.entries.map((entry, index) => {
                      const dateParts = formatAvailabilityDate(entry.date);
                      const isAvailable =
                        entry.availability_mode === "ALL_DAY" ||
                        entry.availability_mode === "AFTER" ||
                        entry.availability_mode === "BEFORE" ||
                        entry.availability_mode === "BETWEEN";

                      const isOff = entry.availability_mode === "OFF";

                      return (
                        <div
                          key={`${entry.date}-${index}`}
                          className="flex items-center gap-2 rounded-xl border border-[#d7dde8] bg-white px-2.5 py-2 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex w-[58px] shrink-0 flex-col items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-1.5 py-1.5 text-center">
                            <span className="text-[14px] font-bold leading-none text-[#101827]">
                              {dateParts.weekday}
                            </span>
                            <span className="mt-1 text-[11px] font-semibold leading-none text-[#667085]">
                              {dateParts.dayMonth}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[15px] font-bold leading-tight text-[#101827] dark:text-slate-100">
                              {formatAvailabilitySummary(entry)}
                            </div>

                            {entry.note?.trim() ? (
                              <div className="mt-1 line-clamp-1 text-[12px] font-medium text-[#667085] dark:text-slate-400">
                                {entry.note}
                              </div>
                            ) : null}
                          </div>

                          <span
                            className={[
                              "shrink-0 rounded-lg px-2.5 py-2 text-[13px] font-bold",
                              isAvailable
                                ? "bg-[#dcfce7] text-[#166534]"
                                : isOff
                                  ? "bg-[#ede9fe] text-[#5b21b6]"
                                  : "bg-[#fee2e2] text-[#991b1b]",
                            ].join(" ")}
                          >
                            {isAvailable
                              ? "Available"
                              : isOff
                                ? "OFF"
                                : "Unavailable"}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      {t(
                        "scheduler.masterData.workers.drawer.noAvailabilitySubmitted",
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="space-y-5">
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div
                className={`rounded-2xl border p-3 shadow-sm ${getDrawerMetricToneClass(
                  isActive ? "success" : "danger",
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
                  disciplineTone,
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
            <section
              className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1.5 ${getDrawerSectionAccentClass(
                "blue",
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t("scheduler.masterData.workers.drawer.profileOverview")}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {t(
                      "scheduler.masterData.workers.drawer.profileOverviewSubtitle",
                    )}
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
                      {t(
                        "scheduler.masterData.workers.columns.preferredLocation",
                      )}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatLabel(worker.preferredLocation)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t(
                        "scheduler.masterData.workers.drawer.preferredLanguage",
                      )}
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
                "emerald",
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t("scheduler.mdm.salary.sectionTitle")}
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("scheduler.mdm.salary.sectionSubtitle")}
                </p>

                {worker.payType?.trim().toLowerCase() === "monthly" ||
                worker.employmentType.toLowerCase().includes("full") ? (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.mdm.salary.monthlySalary")}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatMoneyValue(worker.monthlySalary)}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t(
                          "scheduler.masterData.workers.form.fields.workingPackage",
                        )}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatLabel(worker.workingPackage)}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.mdm.salary.annualLeaveEntitlementDays")}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatNumberValue(worker.annualLeaveEntitlementDays)}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.mdm.salary.medicalLeaveEntitlementDays")}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatNumberValue(worker.medicalLeaveEntitlementDays)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {t("scheduler.mdm.salary.hourlyRate")}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatMoneyValue(worker.hourlyRate)} / hr
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
            <section
              className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1.5 ${getDrawerSectionAccentClass(
                "violet",
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t("scheduler.masterData.workers.drawer.employmentMatching")}
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t(
                    "scheduler.masterData.workers.drawer.employmentMatchingSubtitle",
                  )}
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
                        {t(
                          "scheduler.masterData.workers.drawer.preferredLocations",
                        )}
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
                        {t(
                          "scheduler.masterData.workers.drawer.schedulingStatus",
                        )}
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
                    : "rose",
              )} dark:border-slate-800 dark:bg-slate-950`}
            >
              <div className="pl-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t(
                        "scheduler.masterData.workers.drawer.reliabilityDiscipline",
                      )}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {t(
                        "scheduler.masterData.workers.drawer.reliabilityDisciplineSubtitle",
                      )}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${getDrawerMetricToneClass(
                      disciplineTone,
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
                "amber",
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
                  {remarks ||
                    t("scheduler.masterData.workers.drawer.noRemarks")}
                </div>
              </div>
            </section>

            <section
              className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1.5 ${getDrawerSectionAccentClass(
                "emerald",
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
                    const isLast =
                      index === disciplineSummary.timeline.length - 1;

                    return (
                      <div key={event.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <span
                            className={`mt-1 h-2.5 w-2.5 rounded-full ${getTimelineToneClass(
                              event.tone,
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

            {worker.status.toLowerCase() === "active" ? (
              <button
                type="button"
                onClick={() => onDisable(worker)}
                disabled={isDisabling}
                className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-600 shadow-sm transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                {isDisabling
                  ? t("scheduler.masterData.workers.drawer.disabling")
                  : t("scheduler.masterData.workers.drawer.disable")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onDisable(worker)}
                disabled={isDisabling}
                className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 shadow-sm transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300 dark:hover:bg-emerald-950/30"
              >
                {isDisabling
                  ? t("scheduler.common.enabling")
                  : t("scheduler.common.enable")}
              </button>
            )}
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
        <div className="ml-auto shrink-0">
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
          (worker.skills ?? []).length - topSkills.length,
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
                    worker.workerId,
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
                        worker.status,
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
                        worker.employmentType,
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
                    {t(
                      "scheduler.masterData.workers.columns.preferredLocation",
                    )}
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
                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  aria-label={t("scheduler.common.edit")}
                  title={t("scheduler.common.edit")}
                >
                  <Pencil className="h-4 w-4" />
                </button>

                {worker.status.toLowerCase() === "active" ? (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDisable(worker);
                    }}
                    disabled={isDisablingWorker}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300 dark:hover:bg-rose-950/30"
                    aria-label={t("scheduler.common.disable")}
                    title={t("scheduler.common.disable")}
                  >
                    <Ban className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      void onDisable(worker);
                    }}
                    disabled={isDisablingWorker}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-600 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300 dark:hover:bg-emerald-950/30"
                    aria-label={t("scheduler.common.enable")}
                    title={t("scheduler.common.enable")}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
const INITIAL_VISIBLE_ROWS = 24;
const LOAD_MORE_ROWS_STEP = 24;
const LOAD_MORE_THRESHOLD_PX = 320;

function MobileWorkerFilterSheet({
  t,
  isOpen,
  employmentFilter,
  statusFilter,
  reliabilityFilter,
  locationFilter,
  locationOptions,
  activeFilterCount,
  onClose,
  onClearFilters,
  onEmploymentChange,
  onStatusChange,
  onReliabilityChange,
  onLocationChange,
  onToggleActiveOnly,
  onToggleInactiveOnly,
  onToggleRiskOnly,
}: {
  t: TranslateFn;
  isOpen: boolean;
  employmentFilter: WorkerEmploymentFilter;
  statusFilter: WorkerStatusFilter;
  reliabilityFilter: WorkerReliabilityFilter;
  locationFilter: string;
  locationOptions: string[];
  activeFilterCount: number;
  onClose: () => void;
  onClearFilters: () => void;
  onEmploymentChange: (value: WorkerEmploymentFilter) => void;
  onStatusChange: (value: WorkerStatusFilter) => void;
  onReliabilityChange: (value: WorkerReliabilityFilter) => void;
  onLocationChange: (value: string) => void;
  onToggleActiveOnly: () => void;
  onToggleInactiveOnly: () => void;
  onToggleRiskOnly: () => void;
}) {
  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[3px] md:hidden"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 bottom-0 z-50 md:hidden">
        <div className="rounded-t-[30px] border border-slate-200 bg-white shadow-[0_-24px_60px_rgba(15,23,42,0.22)] dark:border-slate-800 dark:bg-slate-950">
          <div className="flex justify-center pb-2 pt-3">
            <div className="h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
          </div>

          <div className="flex items-start justify-between gap-3 px-4 pb-3">
            <div>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold">
                    {t("scheduler.masterData.workers.filters.title")}
                  </span>

                  {activeFilterCount > 0 && (
                    <span className="inline-flex items-center justify-center rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Refine worker records for faster review.
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              aria-label={t("scheduler.common.close")}
              title={t("scheduler.common.close")}
            >
              ×
            </button>
          </div>

          <div className="max-h-[68dvh] overflow-y-auto px-4 pb-4">
            <div className="space-y-4">
              <section className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.filters.employment")}
                </div>
                <select
                  value={employmentFilter}
                  onChange={(event) =>
                    onEmploymentChange(
                      event.target.value as WorkerEmploymentFilter,
                    )
                  }
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                >
                  <option value="all">
                    {t("scheduler.masterData.workers.filters.allTypes")}
                  </option>
                  <option value="full-time">
                    {t("scheduler.masterData.workers.filters.fullTime")}
                  </option>
                  <option value="part-time">
                    {t("scheduler.masterData.workers.filters.partTime")}
                  </option>
                </select>
              </section>

              <section className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.filters.status")}
                </div>
                <select
                  value={statusFilter}
                  onChange={(event) =>
                    onStatusChange(event.target.value as WorkerStatusFilter)
                  }
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                >
                  <option value="all">
                    {t("scheduler.masterData.workers.filters.all")}
                  </option>
                  <option value="active">
                    {t("scheduler.masterData.workers.status.active")}
                  </option>
                  <option value="inactive">
                    {t("scheduler.masterData.workers.status.inactive")}
                  </option>
                </select>
              </section>

              <section className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.filters.reliability")}
                </div>
                <select
                  value={reliabilityFilter}
                  onChange={(event) =>
                    onReliabilityChange(
                      event.target.value as WorkerReliabilityFilter,
                    )
                  }
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                >
                  <option value="all">
                    {t("scheduler.masterData.workers.filters.allSignals")}
                  </option>
                  <option value="good">
                    {t("scheduler.masterData.workers.reliability.good")}
                  </option>
                  <option value="warning">
                    {t("scheduler.masterData.workers.reliability.warning")}
                  </option>
                  <option value="risk">
                    {t("scheduler.masterData.workers.reliability.risk")}
                  </option>
                </select>
              </section>

              <section className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.filters.preferredLocation")}
                </div>
                <select
                  value={locationFilter}
                  onChange={(event) => onLocationChange(event.target.value)}
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                >
                  <option value="all">
                    {t("scheduler.masterData.workers.filters.allLocations")}
                  </option>
                  {locationOptions.map((location) => (
                    <option key={location} value={location}>
                      {location}
                    </option>
                  ))}
                </select>
              </section>

              <section className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.masterData.workers.quickFilters.title")}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onToggleActiveOnly}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition ${getQuickFilterClass(
                      statusFilter === "active",
                      "green",
                    )}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${getQuickFilterDotClass("green")}`}
                    />
                    {t("scheduler.masterData.workers.quickFilters.activeOnly")}
                  </button>

                  <button
                    type="button"
                    onClick={onToggleInactiveOnly}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition ${getQuickFilterClass(
                      statusFilter === "inactive",
                      "slate",
                    )}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${getQuickFilterDotClass("slate")}`}
                    />
                    {t(
                      "scheduler.masterData.workers.quickFilters.inactiveOnly",
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onToggleRiskOnly}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition ${getQuickFilterClass(
                      reliabilityFilter === "risk",
                      "red",
                    )}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${getQuickFilterDotClass("red")}`}
                    />
                    {t("scheduler.masterData.workers.quickFilters.riskOnly")}
                  </button>
                </div>
              </section>
            </div>
          </div>

          <div className="border-t border-slate-200 bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onClearFilters}
                className="h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t("scheduler.masterData.workers.emptyStates.clearFilters")}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="h-12 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-sm font-semibold text-white shadow-md transition-all duration-150 hover:from-blue-500 hover:to-indigo-500 hover:shadow-lg"
              >
                {t("scheduler.masterData.workers.filters.apply")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function SchedulerWorkersTab({
  tenantId,
  initialWorkers = [],
  restaurants = [],
  refreshSeq = 0,
  onViewWorkerProfile,
  workerActionController,
}: SchedulerWorkersTabProps) {
  const { t } = useI18n();

  const [localWorkers, setLocalWorkers] =
    useState<SchedulerWorkerRow[]>(initialWorkers);
  const [selectedWorker, setSelectedWorker] =
    useState<SchedulerWorkerRow | null>(null);

  const [workerAvailability, setWorkerAvailability] =
    useState<WorkerAvailabilityRecord | null>(null);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);

  const isDisablingWorker = workerActionController.isDisablingWorker;
  const [isLoadingWorkers, setIsLoadingWorkers] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [loadedRestaurants, setLoadedRestaurants] =
    useState<RestaurantOptionItem[]>(restaurants);
  const [searchQuery, setSearchQuery] = useState("");
  const [employmentFilter, setEmploymentFilter] =
    useState<WorkerEmploymentFilter>("all");
  const [isToolbarExpanded, setIsToolbarExpanded] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth >= 1024;
  });
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<WorkerStatusFilter>("all");
  const [reliabilityFilter, setReliabilityFilter] =
    useState<WorkerReliabilityFilter>("all");

  const [locationFilter, setLocationFilter] = useState("all");
  const [visibleRowCount, setVisibleRowCount] = useState(INITIAL_VISIBLE_ROWS);
  const workersScrollContainerRef = useRef<HTMLDivElement | null>(null);
  /* prevent duplicate worker list requests */
  const isReloadingWorkersRef = useRef(false);
  useEffect(() => {
    setLocalWorkers(initialWorkers);
  }, [initialWorkers]);
  useEffect(() => {
    if (restaurants.length > 0) {
      setLoadedRestaurants(restaurants);
    }
  }, [restaurants]);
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

  const outletOptions = useMemo(() => {
    return loadedRestaurants
      .filter((restaurant) => restaurant.active !== false)
      .map((restaurant) => {
        const id = restaurant.restaurant_id?.trim() ?? "";
        const label = restaurant.name?.trim() || id;

        const rawShifts: RestaurantShiftOption[] =
          restaurant.shifts ??
          restaurant.coverage_requirements ??
          restaurant.operating_slots ??
          [];

        return {
          id,
          label,

          shifts: rawShifts.map((shift: RestaurantShiftOption) => ({
            startTime:
              shift.startTime ??
              shift.start_time ??
              shift.operating_start_time ??
              "11:00",

            endTime:
              shift.endTime ??
              shift.end_time ??
              shift.operating_end_time ??
              "23:00",

            skill: shift.skill ?? shift.required_skill ?? "",

            label:
              shift.label ??
              [
                `${
                  shift.startTime ??
                  shift.start_time ??
                  shift.operating_start_time ??
                  "11:00"
                } - ${
                  shift.endTime ??
                  shift.end_time ??
                  shift.operating_end_time ??
                  "23:00"
                }`,
                shift.skill ?? shift.required_skill ?? "",
                shift.required_workers ?? "",
              ]
                .filter(Boolean)
                .join(" · "),
          })),
        };
      })
      .filter((option) => option.id.length > 0 && option.label.length > 0)
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [loadedRestaurants]);
  const workerActions = useMemo(
    () =>
      buildWorkerMasterActions(t).filter(
        (action) => action.key !== "viewProfile",
      ),
    [t],
  );
  const totalWorkers = localWorkers.length;
  const activeWorkers = localWorkers.filter(
    (worker) => worker.status.toLowerCase() === "active",
  ).length;
  const activeRatio = totalWorkers > 0 ? activeWorkers / totalWorkers : 0;
  const riskWorkers = localWorkers.filter(
    (worker) => worker.reliability === "risk",
  ).length;

  const sortedWorkers = useMemo(() => {
    return [...localWorkers].sort((a, b) =>
      a.workerName.localeCompare(b.workerName),
    );
  }, [localWorkers]);

  const filteredWorkers = useMemo(() => {
    return sortedWorkers.filter((worker) => {
      if (!matchesWorkerSearch(worker, searchQuery)) {
        return false;
      }

      if (
        employmentFilter !== "all" &&
        getNormalizedEmploymentFilterValue(worker.employmentType) !==
          employmentFilter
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
            (location) => location.trim() === locationFilter,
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

  useEffect(() => {
    setVisibleRowCount(INITIAL_VISIBLE_ROWS);
  }, [
    searchQuery,
    employmentFilter,
    statusFilter,
    reliabilityFilter,
    locationFilter,
  ]);

  const visibleWorkers = useMemo(() => {
    return filteredWorkers.slice(0, visibleRowCount);
  }, [filteredWorkers, visibleRowCount]);

  const visibleEndIndex = useMemo(() => {
    return Math.min(visibleWorkers.length, filteredWorkers.length);
  }, [visibleWorkers.length, filteredWorkers.length]);

  const hasMoreWorkersToShow = visibleWorkers.length < filteredWorkers.length;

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

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim().length > 0) count += 1;
    if (employmentFilter !== "all") count += 1;
    if (statusFilter !== "all") count += 1;
    if (reliabilityFilter !== "all") count += 1;
    if (locationFilter !== "all") count += 1;
    return count;
  }, [
    searchQuery,
    employmentFilter,
    statusFilter,
    reliabilityFilter,
    locationFilter,
  ]);

  const loadMoreWorkers = useCallback(() => {
    setVisibleRowCount((prev) => {
      if (prev >= filteredWorkers.length) {
        return prev;
      }

      return Math.min(prev + LOAD_MORE_ROWS_STEP, filteredWorkers.length);
    });
  }, [filteredWorkers.length]);

  const handleWorkersScroll = useCallback((): void => {
    const container = workersScrollContainerRef.current;

    if (!container) return;
    if (isLoadingWorkers) return;
    if (filteredWorkers.length === 0) return;
    if (visibleRowCount >= filteredWorkers.length) return;

    const scrollBottom = container.scrollTop + container.clientHeight;
    const contentBottom = container.scrollHeight;

    if (contentBottom - scrollBottom <= LOAD_MORE_THRESHOLD_PX) {
      loadMoreWorkers();
    }
  }, [
    filteredWorkers.length,
    isLoadingWorkers,
    loadMoreWorkers,
    visibleRowCount,
  ]);

  const reloadWorkers = useCallback(async () => {
    if (!tenantId.trim()) return;

    if (isReloadingWorkersRef.current) {
      return;
    }

    isReloadingWorkersRef.current = true;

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
        },
      );

      const data = (await response.json()) as WorkerListApiResponse;

      if (!response.ok || !data.ok || !Array.isArray(data.items)) {
        throw new Error(data.reason || "Failed to load workers");
      }

      const normalizedWorkers = data.items.map((item) =>
        normalizeWorkerFromApiItem(item, {
          workerId: "",
          workerCode: "",
          workerName: "",
          employmentType: "Part-time",
          assignmentMode: "FIXED",
          workingPackage: "5_DAY",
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
          address: "",
          referral: "",
          payType: "",
          hourlyRate: undefined,
          dailyRate: undefined,
          monthlySalary: undefined,
          annualLeaveEntitlementDays: undefined,
          medicalLeaveEntitlementDays: undefined,
          salaryEffectiveDate: "",

          school: "",
          planningLabel: "",
          workerDisplayLabel: "",
          joinDate: "",
          endDate: "",
          gender: "",
          remarks: "",
        }),
      );

      setLocalWorkers(normalizedWorkers);

      setSelectedWorker((prev) => {
        if (!prev) return prev;
        return (
          normalizedWorkers.find(
            (worker) => worker.workerId === prev.workerId,
          ) || null
        );
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load workers";
      setErrorMessage(message);
    } finally {
      isReloadingWorkersRef.current = false;
      setIsLoadingWorkers(false);
    }
  }, [tenantId]);

  useEffect(() => {
    void reloadWorkers();
  }, [reloadWorkers]);

  const previousRefreshSeqRef = useRef(refreshSeq);

  useEffect(() => {
    if (previousRefreshSeqRef.current === refreshSeq) {
      return;
    }

    previousRefreshSeqRef.current = refreshSeq;

    void reloadWorkers();
  }, [refreshSeq, reloadWorkers]);

  const loadWorkerAvailability = useCallback(
    async (workerId: string) => {
      if (!tenantId.trim() || !workerId.trim()) return;

      try {
        setIsLoadingAvailability(true);
        setWorkerAvailability(null);

        const response = await fetch(
          `/api/workforce/availability/view-by-worker?${new URLSearchParams({
            tenant_id: tenantId,
            worker_id: workerId,
            week_start: getNextWeekStart(),
          }).toString()}`,
        );

        const data = await response.json();

        if (!response.ok || !data.ok) {
          setWorkerAvailability(null);
          return;
        }

        setWorkerAvailability(data?.data?.item || data?.item || null);
      } finally {
        setIsLoadingAvailability(false);
      }
    },
    [tenantId],
  );
  useEffect(() => {
    const container = workersScrollContainerRef.current;

    if (!container) return;
    if (isLoadingWorkers) return;
    if (filteredWorkers.length === 0) return;
    if (visibleRowCount >= filteredWorkers.length) return;

    const containerHasScrollableOverflow =
      container.scrollHeight > container.clientHeight + 8;

    if (!containerHasScrollableOverflow) {
      loadMoreWorkers();
    }
  }, [
    filteredWorkers.length,
    isLoadingWorkers,
    loadMoreWorkers,
    visibleRowCount,
  ]);

  function clearAllFilters(): void {
    setSearchQuery("");
    setEmploymentFilter("all");
    setStatusFilter("all");
    setReliabilityFilter("all");
    setLocationFilter("all");
    setVisibleRowCount(INITIAL_VISIBLE_ROWS);
  }

  async function handleQuickUpdateWorkerFields(
    worker: SchedulerWorkerRow,
    patch: Partial<
      Pick<
        SchedulerWorkerRow,
        | "employmentType"
        | "assignmentMode"
        | "workingPackage"
        | "status"
        | "phone"
        | "skills"
        | "preferredLocation"
        | "preferredLocations"
        | "joinDate"
        | "endDate"
        | "preferredLanguage"
        | "gender"
      >
    >,
  ): Promise<void> {
    setErrorMessage("");

    const nextWorker: SchedulerWorkerRow = {
      ...worker,
      ...patch,
    };

    const nextPreferredLocations =
      nextWorker.preferredLocations && nextWorker.preferredLocations.length > 0
        ? nextWorker.preferredLocations.join(", ")
        : nextWorker.preferredLocation || "";

    const formState: WorkerFormState = {
      workerId: nextWorker.workerId,
      workerCode: nextWorker.workerCode || nextWorker.workerId,
      workerName: nextWorker.workerName,
      employmentType: nextWorker.employmentType,
      assignmentMode: (nextWorker.assignmentMode || "FIXED") as
        | "FIXED"
        | "FLOATER",
      workingPackage: (nextWorker.workingPackage || "5_DAY") as
        | "4_DAY"
        | "5_DAY"
        | "6_DAY",
      status: nextWorker.status || "active",
      phone: nextWorker.phone || "",
      employer: nextWorker.employer || "",
      permitType: nextWorker.permitType || "",
      paymentType: nextWorker.paymentType || "",
      address: nextWorker.address || "",
      referral: nextWorker.referral || "",
      payType: nextWorker.payType || "",
      hourlyRate:
        typeof nextWorker.hourlyRate === "number"
          ? String(nextWorker.hourlyRate)
          : "",
      dailyRate:
        typeof nextWorker.dailyRate === "number"
          ? String(nextWorker.dailyRate)
          : "",
      monthlySalary:
        typeof nextWorker.monthlySalary === "number"
          ? String(nextWorker.monthlySalary)
          : "",
      annualLeaveEntitlementDays:
        typeof nextWorker.annualLeaveEntitlementDays === "number"
          ? String(nextWorker.annualLeaveEntitlementDays)
          : "",
      medicalLeaveEntitlementDays:
        typeof nextWorker.medicalLeaveEntitlementDays === "number"
          ? String(nextWorker.medicalLeaveEntitlementDays)
          : "",
      salaryEffectiveDate: nextWorker.salaryEffectiveDate || "",

      preferredLocation: nextWorker.preferredLocation || "",
      preferredLocationsInput: nextPreferredLocations,
      preferredLanguage: nextWorker.preferredLanguage || "",
      school: nextWorker.school || "",
      skillsInput: (nextWorker.skills || []).join(", "),
      joinDate: nextWorker.joinDate || "",
      endDate: nextWorker.endDate || "",
      gender: nextWorker.gender || "",
      remarks: nextWorker.remarks || "",
      fixedAssignmentSlots: nextWorker.fixedAssignmentSlots ?? [],
    };

    try {
      const payload = buildLegacyWorkerUpsertRequest(tenantId, formState);

      const response = await fetch("/api/scheduler/master/worker/upsert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as UpsertApiResponse;

      if (!response.ok || !data.ok) {
        throw new Error(
          data.reason || t("scheduler.masterData.workers.errors.save"),
        );
      }

      const normalizedSavedWorker = normalizeWorkerFromApiItem(
        data.item,
        nextWorker,
      );

      const savedWorker: SchedulerWorkerRow = {
        ...normalizedSavedWorker,

        // preserve local fixed shifts if backend omits them
        fixedAssignmentSlots:
          nextWorker.fixedAssignmentSlots ?? worker.fixedAssignmentSlots ?? [],
      };

      setLocalWorkers((prev) =>
        prev.map((item) => {
          if (item.workerId !== worker.workerId) {
            return item;
          }

          return {
            ...item,
            ...savedWorker,
          };
        }),
      );

      setSelectedWorker((prev) =>
        prev?.workerId === worker.workerId
          ? {
              ...prev,
              ...savedWorker,
            }
          : prev,
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : t("scheduler.masterData.workers.errors.save");

      setErrorMessage(message);
      window.alert(message);
    }
  }

  return (
    <>
      <div className="flex min-h-0 flex-col gap-4">
        <div className="sticky top-2 z-20 rounded-2xl bg-white/95 dark:bg-slate-950/90">
          <div>
            <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center">
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 md:grid-cols-[minmax(260px,1.4fr)_160px_140px_160px_180px_40px]">
                <SchedulerSearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onReset={() => setSearchQuery("")}
                  placeholder={t(
                    "scheduler.masterData.workers.searchPlaceholder",
                  )}
                  wrapperClassName="min-w-0"
                  inputClassName="h-9 rounded-xl border-slate-200 bg-white text-slate-900 focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
                />

                <select
                  value={employmentFilter}
                  onChange={(event) =>
                    setEmploymentFilter(
                      event.target.value as WorkerEmploymentFilter,
                    )
                  }
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="all">
                    {t("scheduler.masterData.workers.filters.allTypes")}
                  </option>
                  <option value="full-time">
                    {t("scheduler.masterData.workers.filters.fullTime")}
                  </option>
                  <option value="part-time">
                    {t("scheduler.masterData.workers.filters.partTime")}
                  </option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as WorkerStatusFilter)
                  }
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="all">
                    {t("scheduler.masterData.workers.filters.all")}
                  </option>
                  <option value="active">
                    {t("scheduler.masterData.workers.status.active")}
                  </option>
                  <option value="inactive">
                    {t("scheduler.masterData.workers.status.inactive")}
                  </option>
                </select>

                <select
                  value={reliabilityFilter}
                  onChange={(event) =>
                    setReliabilityFilter(
                      event.target.value as WorkerReliabilityFilter,
                    )
                  }
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="all">
                    {t("scheduler.masterData.workers.filters.allSignals")}
                  </option>
                  <option value="good">
                    {t("scheduler.masterData.workers.reliability.good")}
                  </option>
                  <option value="warning">
                    {t("scheduler.masterData.workers.reliability.warning")}
                  </option>
                  <option value="risk">
                    {t("scheduler.masterData.workers.reliability.risk")}
                  </option>
                </select>

                <select
                  value={locationFilter}
                  onChange={(event) => setLocationFilter(event.target.value)}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="all">
                    {t("scheduler.masterData.workers.filters.allLocations")}
                  </option>
                  {locationOptions.map((location) => (
                    <option key={location} value={location}>
                      {location}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (
                      typeof window !== "undefined" &&
                      window.innerWidth < 1024
                    ) {
                      setIsMobileFilterOpen(true);
                      return;
                    }

                    setIsToolbarExpanded((prev) => !prev);
                  }}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  title={
                    isToolbarExpanded
                      ? t("scheduler.masterData.workers.filters.collapse")
                      : t("scheduler.masterData.workers.filters.expand")
                  }
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${
                      isToolbarExpanded ? "rotate-180" : ""
                    }`}
                  />
                  {activeFilterCount > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-500 px-1 text-[10px] font-semibold text-white">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>
              </div>
            </div>

            {isToolbarExpanded ? (
              <div className="mt-3 hidden items-center md:flex">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      !hasActiveFilters
                        ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">
                      A
                    </span>
                    {t("scheduler.masterData.workers.filters.all")}
                    <span className="text-[10px] font-semibold">
                      {totalWorkers}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) =>
                        prev === "active" ? "all" : "active",
                      )
                    }
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      statusFilter === "active"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    {t("scheduler.masterData.workers.status.active")}
                    <span className="text-[10px] font-semibold">
                      {activeWorkers}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) =>
                        prev === "inactive" ? "all" : "inactive",
                      )
                    }
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      statusFilter === "inactive"
                        ? "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-slate-400" />
                    {t("scheduler.masterData.workers.status.inactive")}
                    <span className="text-[10px] font-semibold">
                      {Math.max(totalWorkers - activeWorkers, 0)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setReliabilityFilter((prev) =>
                        prev === "risk" ? "all" : "risk",
                      )
                    }
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      reliabilityFilter === "risk"
                        ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    {t("scheduler.masterData.workers.reliability.risk")}
                    <span className="text-[10px] font-semibold">
                      {riskWorkers}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setEmploymentFilter((prev) =>
                        prev === "full-time" ? "all" : "full-time",
                      )
                    }
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      employmentFilter === "full-time"
                        ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {t("scheduler.masterData.workers.filters.fullTime")}
                    <span className="text-[10px] font-semibold">
                      {
                        localWorkers.filter(
                          (worker) =>
                            getNormalizedEmploymentFilterValue(
                              worker.employmentType,
                            ) === "full-time",
                        ).length
                      }
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setEmploymentFilter((prev) =>
                        prev === "part-time" ? "all" : "part-time",
                      )
                    }
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      employmentFilter === "part-time"
                        ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {t("scheduler.masterData.workers.filters.partTime")}
                    <span className="text-[10px] font-semibold">
                      {
                        localWorkers.filter(
                          (worker) =>
                            getNormalizedEmploymentFilterValue(
                              worker.employmentType,
                            ) === "part-time",
                        ).length
                      }
                    </span>
                  </button>
                </div>

                <div className="ml-auto">
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-600 shadow-sm transition hover:bg-slate-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-slate-800 dark:hover:text-blue-300"
                    >
                      <span className="text-slate-400">×</span>
                      {t(
                        "scheduler.masterData.workers.emptyStates.clearFilters",
                      )}
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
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
            onAddWorker={workerActionController.openAddWorkerModal}
            onClearFilters={clearAllFilters}
          />
        ) : (
          <div className="flex max-h-[calc(100vh-260px)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950/20 lg:max-h-[calc(100vh-290px)]">
            <div className="border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-baseline gap-2">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t("scheduler.masterData.workers.records.title")}
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {formatRangeLabel(
                      0,
                      visibleEndIndex,
                      filteredWorkers.length,
                      t,
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={workerActionController.openAddWorkerModal}
                  className="inline-flex h-9 items-center gap-2 rounded-xl bg-blue-600 px-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  {t("scheduler.masterData.workers.addWorker")}
                </button>
              </div>
            </div>

            <div
              ref={workersScrollContainerRef}
              onScroll={handleWorkersScroll}
              className="max-h-[calc(100vh-390px)] overflow-y-auto"
            >
              <div className="p-3 md:hidden">
                <MobileWorkerCards
                  t={t}
                  workers={visibleWorkers}
                  selectedWorkerId={selectedWorker?.workerId}
                  isDisablingWorker={isDisablingWorker}
                  onSelect={(worker) => {
                    setSelectedWorker(worker);
                    void loadWorkerAvailability(worker.workerId);
                  }}
                  onEdit={workerActionController.openEditWorkerModal}
                  onDisable={async (worker) => {
                    if (worker.status.toLowerCase() === "active") {
                      workerActionController.openDisableWorkerDialog(worker);
                      return;
                    }

                    await workerActionController.enableWorker(worker);
                  }}
                />
              </div>

              <WorkerMdmDesktopTable
                workers={visibleWorkers}
                selectedWorkerId={selectedWorker?.workerId}
                isDisablingWorker={isDisablingWorker}
                workerActions={workerActions}
                onSelectWorker={(worker) => {
                  setSelectedWorker(worker);
                  void loadWorkerAvailability(worker.workerId);
                }}
                onViewProfileWorker={(worker) => {
                  onViewWorkerProfile?.(worker.workerId);
                }}
                onEditWorker={workerActionController.openEditWorkerModal}
                onDisableWorker={workerActionController.openDisableWorkerDialog}
                onEnableWorker={workerActionController.enableWorker}
                onUpdateWorkerFields={handleQuickUpdateWorkerFields}
                outletOptions={outletOptions}
                tenantId={tenantId}
              />
            </div>
            <div className="border-t border-slate-200 px-2 py-2 dark:border-slate-800">
              {hasMoreWorkersToShow ? (
                <div className="mt-0 text-center text-xs text-slate-400 dark:text-slate-500">
                  Loading more...
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
      <MobileWorkerFilterSheet
        t={t}
        isOpen={isMobileFilterOpen}
        employmentFilter={employmentFilter}
        statusFilter={statusFilter}
        reliabilityFilter={reliabilityFilter}
        locationFilter={locationFilter}
        locationOptions={locationOptions}
        activeFilterCount={activeFilterCount}
        onClose={() => setIsMobileFilterOpen(false)}
        onClearFilters={() => {
          clearAllFilters();
          setIsMobileFilterOpen(false);
        }}
        onEmploymentChange={setEmploymentFilter}
        onStatusChange={setStatusFilter}
        onReliabilityChange={setReliabilityFilter}
        onLocationChange={setLocationFilter}
        onToggleActiveOnly={() =>
          setStatusFilter((prev) => (prev === "active" ? "all" : "active"))
        }
        onToggleInactiveOnly={() =>
          setStatusFilter((prev) => (prev === "inactive" ? "all" : "inactive"))
        }
        onToggleRiskOnly={() =>
          setReliabilityFilter((prev) => (prev === "risk" ? "all" : "risk"))
        }
      />

      <WorkerDetailDrawer
        t={t}
        worker={selectedWorker}
        availability={workerAvailability}
        isLoadingAvailability={isLoadingAvailability}
        isDisabling={workerActionController.isDisablingWorker}
        onClose={() => setSelectedWorker(null)}
        onEdit={workerActionController.openEditWorkerModal}
        onDisable={(worker) => {
          if (worker.status.toLowerCase() === "active") {
            workerActionController.openDisableWorkerDialog(worker);
            return;
          }

          void workerActionController.enableWorker(worker);
        }}
      />
    </>
  );
}
