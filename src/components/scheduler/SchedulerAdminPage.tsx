"use client";

/* ======================================================================
   src/components/scheduler/SchedulerAdminPage.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler admin landing page for MVP.

   This page provides:
   - tenant selector
   - schedule date selector
   - workspace-style admin header
   - top-right action buttons
   - left-side admin controls + summary
   - right-side detailed master data tables
   - dedicated Scheduler Admin run/results flow

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ ADD: tenant selector for Scheduler Admin MVP
   - ✅ ADD: schedule date selector for Scheduler Admin MVP
   - ✅ ADD: workspace-style admin header
   - ✅ ADD: top-right action buttons
       • Generate Schedule
       • View Results / Master Data toggle
       • Send Notifications (disabled placeholder)
   - ✅ UPDATE: convert admin page into true split-workspace layout
       • left  = Scheduler Run Controls + Master Data Summary
       • right = detailed master data tables / results table
   - ✅ UPDATE: align Scheduler Admin visual style with Scheduler Workspace
   - ✅ UPDATE: normalize left/right panel body structure for better visual alignment
   - ✅ ADD: Generate Schedule calls /api/scheduler/run
   - ✅ ADD: View Results calls /api/scheduler/results
   - ✅ ADD: shared workspace output state for run responses
   - ✅ ADD: loading + error state for scheduler run/results/master
   - ✅ ADD: load real master data from /api/scheduler/master for selected tenant
   - ✅ ADD: right panel toggle between Master Data Details and Scheduler Results
   - ✅ UPDATE: View Results button now toggles to Master Data after results are shown
   - ✅ UPDATE: right-side admin detail panel now renders real master data by default
   - ✅ UPDATE: left-side master data summary now reflects real backend counts
   - ✅ REMOVE: duplicated lower summary section
   - ✅ REMOVE: left-rail actions block
   - ✅ KEEP: Back to Admin / workspace switching behavior
   - ✅ KEEP: mobile-safe responsive stacking
   - ✅ KEEP: Send Notifications as disabled placeholder
   - ✅ KEEP: existing UI style and Generate Schedule workspace flow

   2026-03-10
   - ✅ ADD: Worker Phone column in results table for WhatsApp notification readiness

   2026-03-11
   - ✅ FIX: pass selected tenantId into SchedulerWorkspaceView for publish flow
   - ✅ ADD: resolve tenant from URL query when present
   - ✅ ADD: lock tenant selection UI when tenant is supplied in URL context
   - ✅ KEEP: all master/run/results requests bound to selected tenantId state
   - ✅ ADD: schedule date range state (start/end) for admin config
   - ✅ ADD: default range now resolves to current week (Mon-Sun)
   - ✅ UPDATE: admin and workspace context labels now display date range
   - ✅ KEEP: current run/results API compatibility by sending start date as schedule_date
   - ✅ REPLACE: native inline date inputs with Sling-style date range dropdown component
   - ✅ REPLACE: View Results now sends true date range to /api/scheduler/results

   2026-03-11
   - ✅ UPDATE: admin page now defaults to Results Table on initial load
   - ✅ ADD: shared loadResults helper for initial load, tenant/date change, and manual toggle
   - ✅ ADD: master detail drill-down state for Workers / Outlets / Requirements / Availability
   - ✅ ADD: clickable Master Data Summary cards to open single-section detail view
   - ✅ ADD: Back to Master Data Details action from single-section master detail mode
   - ✅ HIDE: Send Notifications button via local feature flag
   - ✅ KEEP: existing workspace generation flow unchanged

   2026-03-11
   - ✅ FIX: keep Schedule Config card title correct after summary UX update
   - ✅ UPDATE: move "Select a card to view details" hint into Master Data Summary card
   - ✅ UPDATE: remove explicit "View →" labels for cleaner enterprise admin UI
   - ✅ UPDATE: unify summary card hover styling with subtle blue clickable affordance
   - ✅ UPDATE: pin back action to right side of detail header

   2026-03-11
   - ✅ FIX: pass admin-owned start/end date range into SchedulerWorkspaceView
   - ✅ FIX: sync workspace date picker changes back into admin page state
   - ✅ KEEP: admin/workspace date context now remains aligned when switching views

   2026-03-12
   - ✅ FIX: workspace date range changes now trigger scheduler rerun via admin-owned output loader
   - ✅ ADD: reusable loadWorkspaceSchedule helper for both Generate Schedule and workspace date refresh
   - ✅ KEEP: admin remains the single owner of tenant/date/workspaceOutput state

    2026-03-13
   - ✅ ADD: Week Summary metrics in Admin left panel
     • Assigned
     • Confirmed
     • Pending
     • Declined
     • Open Shifts
   - ✅ ADD: derived weekly summary metrics from scheduler resultsRows
   - ✅ KEEP: backward compatible with existing results API
   - ✅ UPDATE: restyle left-side week summary into Schedule Status list pattern
   - ✅ UPDATE: restyle master data summary into compact single-column summary list
   - ✅ KEEP: existing master detail click behavior unchanged
   - ✅ ADD: client-side Results Table filters for assignment status and worker response
   - ✅ UPDATE: expand results filtering logic to combine search + status + response filters
   - ✅ UPDATE: redesign results header into reference-style search/filter bar
   - ✅ ADD: response summary tabs for All / Pending / Confirmed / Declined
   - ✅ ADD: client-side pagination for Scheduler Results table
   - ✅ ADD: page size selector and compact table footer
   - ✅ ADD: auto-reset current page on filter / tenant / date range changes
   - ✅ KEEP: pagination applies only to filtered scheduler results rows
   - ✅ UPDATE: compact results pagination with ellipsis for large page counts
   - ✅ UPDATE: footer now shows visible result range
   - ✅ ADD: Generate Schedule action inside Schedule Config card
   - ✅ UPDATE: simplify top-right admin action area to results/master toggle only
   - ✅ UPDATE: reshape results table actions into inline Resend / Change buttons
   - ✅ REMOVE: dedicated Notification column from results table
   - ✅ FIX: normalize master table typing to support shared table renderer safely
   - ✅ FIX: remove stale "all" master detail fallback state from admin interactions
   - ✅ FIX: align right-panel header wording between Master Data and Schedules Table
   - ✅ FIX: correct master toolbar count text to avoid duplicated count rendering
   - ✅ ADD: client-side pagination for Master Data tables
   - ✅ ADD: dedicated master table page state and footer controls
   - ✅ FIX: master tab switching now resets master pagination only

   2026-03-16
   - ✅ FIX: master-data request now passes schedule_date for weekly availability fallback
   - ✅ FIX: master-data reload now follows tenant and selected week changes

   2026-03-19
   - ✅ FIX: force tenant = demo for staging-demo.axtrace.ai and demo.axtrace.ai
   - ✅ FIX: force tenant = demo for localhost when dev_host is absent
   - ✅ FIX: force tenant = demo for localhost when dev_host is staging-demo / staging-demo.axtrace.ai / demo.axtrace.ai
   - ✅ UPDATE: tenant selector now locks correctly for demo-bound host context

   2026-03-27
   - ✅ UPDATE: i18n patch for SchedulerAdminPage using t("scheduler.admin.*")
   - ✅ UPDATE: replace hardcoded admin/workspace labels with dictionary keys
   - ✅ KEEP: no backend logic change
   ====================================================================== */

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  Search,
  Plus,
  ArrowLeftRight,
  RefreshCw,
  Pencil,
  Trash2,
  Check,
  X,
  ArrowLeft,
} from "lucide-react";
import SchedulerWorkspaceView from "./SchedulerWorkspaceView";
import SchedulerDateRangePicker from "./ui/SchedulerDateRangePicker";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";
import { useCallback } from "react"; // ← make sure this is added
const TENANT_OPTIONS = [
  { value: "infinix", label: "Infinix" },
  { value: "demo", label: "Demo" },
  { value: "alphaxtec", label: "AlphaXtec" },
] as const;

const WORKER_TYPE_OPTIONS = [
  { value: "FT", label: "FT" },
  { value: "PT", label: "PT" },
] as const;

const EMPLOYER_OPTIONS = [
  { value: "SSTC", label: "SSTC" },
  { value: "ACHIN", label: "ACHIN" },
  { value: "DIRECT", label: "Direct" },
  { value: "DA", label: "DA" },
  { value: "IFM", label: "IFM" },
] as const;

const PERMIT_TYPE_OPTIONS = [
  { value: "WP", label: "Work Permit (WP)" },
  { value: "TWP", label: "Temporary Work Permit (TWP)" },
  { value: "SP", label: "S Pass (SP)" },
  { value: "PRC", label: "PRC Worker" },
  { value: "LTVP", label: "Long-Term Visit Pass (LTVP)" },
  { value: "SG", label: "Singapore Citizen" },
  { value: "PR", label: "Permanent Resident (PR)" },
] as const;

const PAYMENT_TYPE_OPTIONS = [
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
] as const;

const PREFERRED_LOCATION_OPTIONS = [
  { value: "MATTAR RD", label: "MATTAR RD" },
  { value: "HOUGANG", label: "HOUGANG" },
  { value: "TAMPINES", label: "TAMPINES" },
  { value: "BEDOK", label: "BEDOK" },
  { value: "YISHUN", label: "YISHUN" },
  { value: "BOON KENG", label: "BOON KENG" },
  { value: "BISHAN", label: "BISHAN" },
] as const;

type MasterDetailView =
  | "workers"
  | "outlets"
  | "requirements"
  | "availability";

const MASTER_TABS: Array<{
  key: MasterDetailView;
  labelKey: string;
}> = [
  { key: "workers", labelKey: "scheduler.boardUI.workers" },
  { key: "outlets", labelKey: "scheduler.admin.outlets" },
  { key: "requirements", labelKey: "scheduler.admin.requirements" },
  { key: "availability", labelKey: "scheduler.admin.availability" },
];

type SchedulerApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  output_json?: SchedulerDemoOutputJson;
  reason?: string;
};

type SchedulerResultsRow = {
  restaurant_id: string;
  restaurant_name: string;
  date: string;
  shift: string;
  worker_id: string;
  worker_name: string;
  worker_phone?: string;
  status: string;
  worker_response?: "pending" | "confirmed" | "declined";
};

type SchedulerResultsApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  output_json?: SchedulerDemoOutputJson;
  schedule_rows?: SchedulerResultsRow[];
  reason?: string;
  start_date?: string;
  end_date?: string;
};

type SchedulerMasterRestaurant = {
  restaurant_id: string;
  name: string;
  location: string;
  priority: string;
  active: boolean;
};

type SchedulerMasterWorker = {
  worker_id: string;
  name: string;
  worker_type: string;
  skills: string[];
  preferred_locations: string[];
  phone: string;
  active: boolean;
  worker_code?: string;
  employer?: string;
  permit_type?: string;
  payment_type?: string;
  remark?: string;
  gender?: string;
  preferred_language?: string;
  preferredLanguage?: string;
  join_date?: string;
  joinDate?: string;
  end_date?: string;
  endDate?: string;
  worker_display_label?: string;
};

type SchedulerMasterAvailability = {
  worker_id: string;
  date: string;
  available: boolean;
  preferred_shift: string;
};

type SchedulerMasterShiftRequirement = {
  restaurant_id: string;
  date: string;
  shift: string;
  required_workers: number;
  required_skill: string;
};

type SchedulerMasterApiResponse = {
  ok: boolean;
  tenant_id?: string;
  payload?: {
    restaurants: SchedulerMasterRestaurant[];
    workers: SchedulerMasterWorker[];
    availability: SchedulerMasterAvailability[];
    shift_requirements: SchedulerMasterShiftRequirement[];
  };
  reason?: string;
};

type SchedulerWorkerUpsertRequest = {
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
    gender?: string;
    preferred_language?: string;
    join_date?: string;
    end_date?: string;
    preferred_locations?: string[];
    remark?: string;
    worker_display_label?: string;
    active?: boolean;
    skills?: string[];
  };
};

type SchedulerWorkerDeleteRequest = {
  tenant_id: string;
  worker_id: string;
};

type SchedulerWorkerMutationApiResponse = {
  ok: boolean;
  tenant_id?: string;
  worker_id?: string;
  reason?: string;
};

type MasterTableColumn = {
  key: string;
  label: string;
  width: string;
};

type MasterTableRow = Record<string, string>;

type MasterTableConfig = {
  key: MasterDetailView;
  title: string;
  countLabel: string;
  columns: MasterTableColumn[];
  rows: MasterTableRow[];
};

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getStartOfWeekIsoDate(input?: Date): string {
  const date = input ? new Date(input) : new Date();
  const day = date.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + diffToMonday);
  return toIsoDate(start);
}

function getEndOfWeekIsoDate(input?: Date): string {
  const date = input ? new Date(input) : new Date();
  const day = date.getDay();
  const diffToSunday = day === 0 ? 0 : 7 - day;
  const end = new Date(date);
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() + diffToSunday);
  return toIsoDate(end);
}

function normalizeDateRange(start: string, end: string): { start: string; end: string } {
  if (!start && !end) {
    return {
      start: getStartOfWeekIsoDate(),
      end: getEndOfWeekIsoDate(),
    };
  }

  if (!start) {
    return { start: end, end };
  }

  if (!end) {
    return { start, end: start };
  }

  return start <= end ? { start, end } : { start: end, end: start };
}

function resolveTenantContextFromUrl(): {
  tenantId: string;
  tenantLocked: boolean;
} {
  if (typeof window === "undefined") {
    return {
      tenantId: "",
      tenantLocked: false,
    };
  }

  const host = window.location.host.trim().toLowerCase();
  const params = new URLSearchParams(window.location.search);

  const rawTenant = (params.get("tenant") || "").trim().toLowerCase();
  const rawDevHost = (params.get("dev_host") || "").trim().toLowerCase();

  const isLocalhost =
    host === "localhost:3000" ||
    host === "localhost" ||
    host.startsWith("localhost:");

  const isDemoHost =
    host === "staging-demo.axtrace.ai" ||
    host === "demo.axtrace.ai";

  const isDemoDevHost =
    rawDevHost === "staging-demo.axtrace.ai" ||
    rawDevHost === "demo.axtrace.ai" ||
    rawDevHost === "staging-demo";

  const shouldForceDemo =
    isDemoHost ||
    isDemoDevHost ||
    (isLocalhost && !rawDevHost);

  if (shouldForceDemo) {
    return {
      tenantId: "demo",
      tenantLocked: false,
    };
  }

  if (rawTenant) {
    return {
      tenantId: rawTenant,
      tenantLocked: true,
    };
  }

  return {
    tenantId: "",
    tenantLocked: false,
  };
}

function getTenantLabel(value: string): string {
  const matched = TENANT_OPTIONS.find((opt) => opt.value === value);
  if (matched) return matched.label;

  if (!value.trim()) return "Not bound";

  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function scheduleStatusRowClass(tone: "neutral" | "pending" | "confirmed" | "declined" | "open") {
  const base =
    "flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm";

  switch (tone) {
    case "pending":
      return `${base} border-amber-100 bg-amber-50/80`;
    case "confirmed":
      return `${base} border-green-100 bg-green-50/80`;
    case "declined":
      return `${base} border-red-100 bg-red-50/80`;
    case "open":
      return `${base} border-violet-100 bg-violet-50/80`;
    case "neutral":
    default:
      return `${base} border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/30`;
  }
}

function scheduleStatusCountClass(tone: "neutral" | "pending" | "confirmed" | "declined" | "open") {
  const base =
    "inline-flex min-w-8 items-center justify-center rounded-full border px-2 py-0.5 text-xs font-semibold";

  switch (tone) {
    case "pending":
      return `${base} border-amber-200 bg-amber-100 text-amber-700`;
    case "confirmed":
      return `${base} border-green-200 bg-green-100 text-green-700`;
    case "declined":
      return `${base} border-red-200 bg-red-100 text-red-700`;
    case "open":
      return `${base} border-violet-200 bg-violet-100 text-violet-700`;
    case "neutral":
    default:
      return `${base} border-slate-200 bg-white text-slate-700`;
  }
}

function responseTabBadgeClass(key: "all" | "pending" | "confirmed" | "declined", isActive: boolean) {
  const base =
    "inline-flex min-w-7 items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold";

  if (isActive) {
    switch (key) {
      case "pending":
        return `${base} bg-amber-100 text-amber-700`;
      case "confirmed":
        return `${base} bg-green-100 text-green-700`;
      case "declined":
        return `${base} bg-red-100 text-red-700`;
      case "all":
      default:
        return `${base} bg-blue-100 text-blue-700`;
    }
  }

  switch (key) {
    case "pending":
      return `${base} bg-amber-50 text-amber-600`;
    case "confirmed":
      return `${base} bg-green-50 text-green-600`;
    case "declined":
      return `${base} bg-red-50 text-red-600`;
    case "all":
    default:
      return `${base} bg-slate-100 text-slate-600`;
  }
}

function responseBadge(resp: string) {
  const base =
    "inline-flex items-center rounded-md border px-2 py-[6px] text-[11px] font-medium leading-none";

  switch (resp) {
    case "confirmed":
      return `${base} border-green-200 bg-green-50 text-green-700`;
    case "declined":
      return `${base} border-red-200 bg-red-50 text-red-700`;
    default:
      return `${base} border-yellow-200 bg-yellow-50 text-yellow-700`;
  }
}

function workerTypeBadge(type: string, t: (key: string) => string) {
  const normalized = (type || "").toLowerCase();

  if (
    normalized === "ft" ||
    normalized === "full_time" ||
    normalized === "full-time" ||
    normalized === "full time"
  ) {
    return (
      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
        {t("scheduler.admin.fullTime")}
      </span>
    );
  }

  if (
    normalized === "pt" ||
    normalized === "part_time" ||
    normalized === "part-time" ||
    normalized === "part time"
  ) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
        {t("scheduler.admin.partTime")}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
      {type || t("scheduler.admin.na")}
    </span>
  );
}

function generateNextWorkerCode(workers: SchedulerMasterWorker[]): string {
  let maxNumber = 0;

  for (const worker of workers) {
    const raw = (worker.worker_code || "").trim();
    if (!raw.startsWith("W")) continue;

    const parsed = Number(raw.slice(1));
    if (!Number.isNaN(parsed)) {
      maxNumber = Math.max(maxNumber, parsed);
    }
  }

  const nextNumber = maxNumber + 1;
  return `W${String(nextNumber).padStart(6, "0")}`;
}

function buildWorkerDisplayLabel(input: {
  worker_type?: string;
  name?: string;
  employer?: string;
  permit_type?: string;
  preferred_locations?: string[];
  remark?: string;
}): string {
  const employer = (input.employer || "").trim().toUpperCase();

  const parts = [
    employer,
    (input.worker_type || "").trim().toUpperCase(),
    (input.name || "").trim().toUpperCase(),
    (input.permit_type || "").trim().toUpperCase(),
    (input.preferred_locations?.[0] || "").trim().toUpperCase(),
    (input.remark || "").trim().toUpperCase(),
  ].filter(Boolean);

  return parts.join(" - ");
}

export default function SchedulerAdminPage() {
  const { t } = useI18n();

  const tenantContext = useMemo(() => resolveTenantContextFromUrl(), []);
  const urlTenantId = tenantContext.tenantId;
  const tenantLocked = tenantContext.tenantLocked;

  const initialWeekStart = useMemo(() => getStartOfWeekIsoDate(), []);
  const initialWeekEnd = useMemo(() => getEndOfWeekIsoDate(), []);

  const [view, setView] = useState<"admin" | "workspace">("admin");
  const [rightPanelMode, setRightPanelMode] = useState<"master" | "results">(
    "results"
  );
  const [masterDetailView, setMasterDetailView] =
    useState<MasterDetailView>("workers");

  const [tenantId, setTenantId] = useState<string>(urlTenantId || "infinix");
  const [scheduleStartDate, setScheduleStartDate] = useState<string>(initialWeekStart);
  const [scheduleEndDate, setScheduleEndDate] = useState<string>(initialWeekEnd);

  const [runLoading, setRunLoading] = useState<boolean>(false);
  const [resultsLoading, setResultsLoading] = useState<boolean>(false);
  const [masterLoading, setMasterLoading] = useState<boolean>(false);

  const [runError, setRunError] = useState<string>("");
  const [masterError, setMasterError] = useState<string>("");

  const [workspaceOutput, setWorkspaceOutput] =
    useState<SchedulerDemoOutputJson | null>(null);

  const [resultsRows, setResultsRows] = useState<SchedulerResultsRow[]>([]);
  const [resultsSearch, setResultsSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [responseFilter, setResponseFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(15);
  const [masterCurrentPage, setMasterCurrentPage] = useState<number>(1);
  const [masterPageSize, setMasterPageSize] = useState<number>(15);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>("");
  const [inlineEditMode, setInlineEditMode] = useState<"none" | "add" | "edit">("none");
  const [inlineEditWorkerId, setInlineEditWorkerId] = useState<string>("");
  const [workerFormLoading, setWorkerFormLoading] = useState<boolean>(false);

  const [workerFormState, setWorkerFormState] = useState<{
    worker_id: string;
    worker_code: string;
    name: string;
    worker_type: string;
    phone: string;
    employer: string;
    permit_type: string;
    payment_type: string;
    gender: string;
    preferredLanguage: string;
    joinDate: string;
    endDate: string;
    preferred_locations: string;
    remark: string;
    active: boolean;
    fixedAssignmentSlots: [];
  }>({
    worker_id: "",
    worker_code: "",
    name: "",
    worker_type: "FT",
    phone: "",
    employer: "",
    permit_type: "",
    payment_type: "",
    gender: "",
    preferredLanguage: "",
    joinDate: "",
    endDate: "",
    preferred_locations: "",
    remark: "",
    active: true,
    fixedAssignmentSlots: [],
  });

  const isWorkerInlineEditing =
    rightPanelMode === "master" &&
    masterDetailView === "workers" &&
    inlineEditMode !== "none";

  function resetWorkerForm() {
    setWorkerFormState({
      worker_id: "",
      worker_code: "",
      name: "",
      worker_type: "FT",
      phone: "",
      employer: "",
      permit_type: "",
      payment_type: "",
      gender: "",
      preferredLanguage: "",
      joinDate: "",
      endDate: "",
      preferred_locations: "",
      remark: "",
      active: true,
      fixedAssignmentSlots: [],
    });
  }

  function buildWorkerFromForm(existing?: SchedulerMasterWorker): SchedulerMasterWorker {
    const preferredLocations = workerFormState.preferred_locations
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const normalizedWorkerType = workerFormState.worker_type.trim() || "FT";
    const normalizedName = workerFormState.name.trim();
    const normalizedPermitType = workerFormState.permit_type.trim();
    const normalizedRemark = workerFormState.remark.trim();
    const normalizedWorkerCode =
      workerFormState.worker_code.trim() ||
      existing?.worker_code?.trim() ||
      generateNextWorkerCode(masterWorkers);

    return {
      worker_id: workerFormState.worker_id,
      worker_code: normalizedWorkerCode,
      name: normalizedName,
      worker_type: normalizedWorkerType,
      phone: workerFormState.phone.trim(),
      employer: workerFormState.employer.trim(),
      permit_type: normalizedPermitType,
      payment_type: workerFormState.payment_type.trim(),
      gender: workerFormState.gender,
      preferred_language: workerFormState.preferredLanguage,
      join_date: workerFormState.joinDate,
      end_date: workerFormState.endDate,
      preferred_locations: preferredLocations,
      remark: normalizedRemark,
      skills: existing?.skills || [],
      active: workerFormState.active,
      worker_display_label: buildWorkerDisplayLabel({
        worker_type: normalizedWorkerType,
        name: normalizedName,
        employer: workerFormState.employer.trim(),
        permit_type: normalizedPermitType,
        preferred_locations: preferredLocations,
        remark: normalizedRemark,
      }),
    };
  }

  function onCancelInlineEdit() {
    setInlineEditMode("none");
    setInlineEditWorkerId("");
    resetWorkerForm();
  }

  function renderInlineWorkerCell(columnKey: string, rowWorkerId?: string): ReactNode {
    const inputClassName =
      "h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none";

    const textareaClassName =
      "w-full min-w-0 resize-none rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-700 outline-none";

    switch (columnKey) {
      case "worker_display_label":
        return (
          <div className="min-h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {buildWorkerDisplayLabel({
              worker_type: workerFormState.worker_type,
              name: workerFormState.name,
              employer: workerFormState.employer,
              permit_type: workerFormState.permit_type,
              preferred_locations: workerFormState.preferred_locations
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean),
              remark: workerFormState.remark,
            }) || t("scheduler.admin.workerLabelAutoGenerated")}
          </div>
        );

      case "worker_code":
        return (
          <input
            value={workerFormState.worker_code}
            readOnly
            onClick={(e) => e.stopPropagation()}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500 outline-none cursor-not-allowed"
          />
        );

      case "name":
        return (
          <input
            value={workerFormState.name}
            onChange={(e) =>
              setWorkerFormState((prev) => ({ ...prev, name: e.target.value }))
            }
            onClick={(e) => e.stopPropagation()}
            className={inputClassName}
          />
        );

      case "worker_type":
        return (
          <select
            value={workerFormState.worker_type}
            onChange={(e) =>
              setWorkerFormState((prev) => ({ ...prev, worker_type: e.target.value }))
            }
            onClick={(e) => e.stopPropagation()}
            className={inputClassName}
          >
            {WORKER_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case "employer":
        return (
          <select
            value={workerFormState.employer}
            onChange={(e) =>
              setWorkerFormState((prev) => ({ ...prev, employer: e.target.value }))
            }
            onClick={(e) => e.stopPropagation()}
            className={inputClassName}
          >
            <option value="">{t("scheduler.admin.selectEmployer")}</option>
            {EMPLOYER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case "permit_type":
        return (
          <select
            value={workerFormState.permit_type}
            onChange={(e) =>
              setWorkerFormState((prev) => ({ ...prev, permit_type: e.target.value }))
            }
            onClick={(e) => e.stopPropagation()}
            className={inputClassName}
          >
            <option value="">{t("scheduler.admin.selectPermitType")}</option>
            {PERMIT_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case "payment_type":
        return (
          <select
            value={workerFormState.payment_type}
            onChange={(e) =>
              setWorkerFormState((prev) => ({ ...prev, payment_type: e.target.value }))
            }
            onClick={(e) => e.stopPropagation()}
            className={inputClassName}
          >
            <option value="">{t("scheduler.admin.selectPaymentType")}</option>
            {PAYMENT_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case "preferred_locations":
        return (
          <select
            value={workerFormState.preferred_locations}
            onChange={(e) =>
              setWorkerFormState((prev) => ({
                ...prev,
                preferred_locations: e.target.value,
              }))
            }
            onClick={(e) => e.stopPropagation()}
            className={inputClassName}
          >
            <option value="">{t("scheduler.admin.selectPreferredLocation")}</option>
            {PREFERRED_LOCATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case "phone":
        return (
          <input
            value={workerFormState.phone}
            onChange={(e) =>
              setWorkerFormState((prev) => ({ ...prev, phone: e.target.value }))
            }
            onClick={(e) => e.stopPropagation()}
            className={inputClassName}
          />
        );

      case "remark":
        return (
          <textarea
            value={workerFormState.remark}
            onChange={(e) =>
              setWorkerFormState((prev) => ({ ...prev, remark: e.target.value }))
            }
            onClick={(e) => e.stopPropagation()}
            rows={2}
            className={textareaClassName}
          />
        );

      case "active":
        return (
          <select
            value={workerFormState.active ? "active" : "inactive"}
            onChange={(e) =>
              setWorkerFormState((prev) => ({
                ...prev,
                active: e.target.value === "active",
              }))
            }
            onClick={(e) => e.stopPropagation()}
            className={inputClassName}
          >
            <option value="active">{t("scheduler.admin.active")}</option>
            <option value="inactive">{t("scheduler.admin.inactive")}</option>
          </select>
        );

      case "__actions__": {
        const isCurrentRowEditing =
          inlineEditMode === "add"
            ? rowWorkerId === workerFormState.worker_id
            : inlineEditMode === "edit"
              ? rowWorkerId === inlineEditWorkerId
              : false;

        const canSave =
          isCurrentRowEditing &&
          !workerFormLoading &&
          workerFormState.name.trim() !== "";

        const canCancel =
          isCurrentRowEditing &&
          !workerFormLoading;

        return (
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              disabled={!canSave}
              onClick={(e) => {
                e.stopPropagation();
                if (!canSave) return;
                void onSaveInlineEdit();
              }}
              className={[
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium border",
                canSave
                  ? "border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                  : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed",
              ].join(" ")}
            >
              <Check className="h-4 w-4 shrink-0" />
              {t("scheduler.admin.save")}
            </button>

            <button
              type="button"
              disabled={!canCancel}
              onClick={(e) => {
                e.stopPropagation();
                if (!canCancel) return;
                onCancelInlineEdit();
              }}
              className={[
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium border",
                canCancel
                  ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed",
              ].join(" ")}
            >
              <X className="h-4 w-4 shrink-0" />
              {t("scheduler.admin.cancel")}
            </button>
          </div>
        );
      }

      default:
        return t("scheduler.admin.na");
    }
  }

  async function onSaveInlineEdit() {
    try {
      setWorkerFormLoading(true);
      setMasterError("");

      const existingWorker =
        inlineEditMode === "edit"
          ? masterWorkers.find((worker) => worker.worker_id === inlineEditWorkerId)
          : undefined;

      const normalizedWorkerCode =
        workerFormState.worker_code.trim() ||
        existingWorker?.worker_code?.trim() ||
        generateNextWorkerCode(masterWorkers);

      const normalizedWorkerName = workerFormState.name.trim();

      if (!normalizedWorkerName) {
        setMasterError(t("scheduler.admin.workerNameRequired"));
        return;
      }

      if (!workerFormState.worker_type.trim()) {
        setMasterError(t("scheduler.admin.workerTypeRequired"));
        return;
      }

      const duplicateWorkerCode = masterWorkers.find((worker) => {
        const sameCode =
          (worker.worker_code || "").trim().toLowerCase() ===
          normalizedWorkerCode.toLowerCase();

        if (!sameCode) return false;

        if (inlineEditMode === "edit") {
          return worker.worker_id !== inlineEditWorkerId;
        }

        return true;
      });

      if (duplicateWorkerCode) {
        setMasterError(
          t("scheduler.admin.workerNoExists").replace("{code}", normalizedWorkerCode)
        );
        return;
      }

      const workerToSave = buildWorkerFromForm(existingWorker);
      const payload: SchedulerWorkerUpsertRequest = {
        tenant_id: tenantId,
        worker: {
          worker_id: workerToSave.worker_id,
          worker_code: workerToSave.worker_code,
          name: workerToSave.name,
          worker_type: workerToSave.worker_type,
          phone: workerToSave.phone,
          employer: workerToSave.employer,
          permit_type: workerToSave.permit_type,
payment_type: workerToSave.payment_type,
gender: workerToSave.gender,
preferred_language: workerToSave.preferred_language,
join_date: workerToSave.join_date,
end_date: workerToSave.end_date,
preferred_locations: workerToSave.preferred_locations,
          remark: workerToSave.remark,
          worker_display_label: workerToSave.worker_display_label,
          active: workerToSave.active,
          skills: workerToSave.skills,
        },
      };

      const resp = await fetch("/api/scheduler/master/worker/upsert", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = (await resp.json()) as SchedulerWorkerMutationApiResponse;

      if (!resp.ok || !json.ok) {
        throw new Error(json.reason || t("scheduler.admin.failedToSaveWorker"));
      }

      await loadMasterData();

      setSelectedWorkerId(workerToSave.worker_id);
      setMasterCurrentPage(1);
      onCancelInlineEdit();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("scheduler.admin.failedToSaveWorker");
      setMasterError(message);
    } finally {
      setWorkerFormLoading(false);
    }
  }

  const weekSummary = useMemo(() => {
    const assigned = resultsRows.filter((r) => r.worker_id).length;

    const confirmed = resultsRows.filter(
      (r) => r.worker_response === "confirmed"
    ).length;

    const declined = resultsRows.filter(
      (r) => r.worker_response === "declined"
    ).length;

    const pending = resultsRows.filter(
      (r) => r.worker_id && (!r.worker_response || r.worker_response === "pending")
    ).length;

    const openShifts = resultsRows.filter((r) => !r.worker_id).length;

    return {
      assigned,
      confirmed,
      declined,
      pending,
      openShifts,
    };
  }, [resultsRows]);

  const responseTabItems = useMemo(() => {
    return [
      {
        key: "all",
        label: t("scheduler.workspace.all"),
        count: resultsRows.length,
      },
      {
        key: "pending",
        label: t("scheduler.admin.pending"),
        count: weekSummary.pending,
      },
      {
        key: "confirmed",
        label: t("scheduler.admin.confirmed"),
        count: weekSummary.confirmed,
      },
      {
        key: "declined",
        label: t("scheduler.admin.declined"),
        count: weekSummary.declined,
      },
    ] as const;
  }, [
    resultsRows.length,
    weekSummary.pending,
    weekSummary.confirmed,
    weekSummary.declined,
    t,
  ]);

  function handleResponseTabClick(tabKey: "all" | "pending" | "confirmed" | "declined") {
    setResponseFilter(tabKey);
    setCurrentPage(1);
  }

  function activeBadge(value: string) {
    const isActive = value.toLowerCase() === "active";

    return (
      <span
        className={
          isActive
            ? "inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700"
            : "inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
        }
      >
        {isActive ? t("scheduler.admin.active") : t("scheduler.admin.inactive")}
      </span>
    );
  }

  const filteredResultsRows = useMemo(() => {
    const keyword = resultsSearch.trim().toLowerCase();

    return resultsRows.filter((row) => {
      const searchableText = [
        row.restaurant_id,
        row.restaurant_name,
        row.date,
        row.shift,
        row.worker_id,
        row.worker_name,
        row.worker_phone || "",
        row.status,
        row.worker_response || "pending",
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !keyword || searchableText.includes(keyword);

      const normalizedStatus = (row.status || "").toLowerCase();
      const normalizedResponse = (row.worker_response || "pending").toLowerCase();

      const matchesStatus =
        statusFilter === "all" || normalizedStatus === statusFilter;

      const matchesResponse =
        responseFilter === "all" || normalizedResponse === responseFilter;

      return matchesSearch && matchesStatus && matchesResponse;
    });
  }, [resultsRows, resultsSearch, statusFilter, responseFilter]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredResultsRows.length / pageSize));
  }, [filteredResultsRows.length, pageSize]);

  const paginatedResultsRows = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredResultsRows.slice(startIndex, startIndex + pageSize);
  }, [filteredResultsRows, currentPage, pageSize]);

  const pageStartItem = useMemo(() => {
    if (filteredResultsRows.length === 0) return 0;
    return (currentPage - 1) * pageSize + 1;
  }, [filteredResultsRows.length, currentPage, pageSize]);

  const pageEndItem = useMemo(() => {
    if (filteredResultsRows.length === 0) return 0;
    return Math.min(currentPage * pageSize, filteredResultsRows.length);
  }, [filteredResultsRows.length, currentPage, pageSize]);

  const visiblePaginationItems = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    if (currentPage <= 3) {
      return [1, 2, 3, 4, "ellipsis-right", totalPages];
    }

    if (currentPage >= totalPages - 2) {
      return [
        1,
        "ellipsis-left",
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }

    return [
      1,
      "ellipsis-left",
      currentPage - 1,
      currentPage,
      currentPage + 1,
      "ellipsis-right",
      totalPages,
    ];
  }, [currentPage, totalPages]);

  const [masterRestaurants, setMasterRestaurants] = useState<
    SchedulerMasterRestaurant[]
  >([]);
  const [masterWorkers, setMasterWorkers] = useState<SchedulerMasterWorker[]>([]);
  const [masterAvailability, setMasterAvailability] = useState<
    SchedulerMasterAvailability[]
  >([]);
  const [masterShiftRequirements, setMasterShiftRequirements] = useState<
    SchedulerMasterShiftRequirement[]
  >([]);

  const filteredMasterWorkers = useMemo(() => {
    const keyword = resultsSearch.trim().toLowerCase();
    if (!keyword) return masterWorkers;

    return masterWorkers.filter((worker) =>
      [
        worker.worker_id,
        worker.worker_code || "",
        worker.worker_display_label || "",
        worker.name,
        worker.worker_type,
        worker.phone,
        worker.employer || "",
        worker.permit_type || "",
        worker.payment_type || "",
        worker.remark || "",
        ...(worker.preferred_locations || []),
        ...(worker.skills || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [masterWorkers, resultsSearch]);

  const filteredMasterRestaurants = useMemo(() => {
    const keyword = resultsSearch.trim().toLowerCase();
    if (!keyword) return masterRestaurants;

    return masterRestaurants.filter((restaurant) =>
      [
        restaurant.restaurant_id,
        restaurant.name,
        restaurant.location,
        restaurant.priority,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [masterRestaurants, resultsSearch]);

  const filteredMasterRequirements = useMemo(() => {
    const keyword = resultsSearch.trim().toLowerCase();
    if (!keyword) return masterShiftRequirements;

    return masterShiftRequirements.filter((row) =>
      [
        row.restaurant_id,
        row.date,
        row.shift,
        row.required_skill,
        String(row.required_workers),
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [masterShiftRequirements, resultsSearch]);

  const filteredMasterAvailability = useMemo(() => {
    const keyword = resultsSearch.trim().toLowerCase();
    if (!keyword) return masterAvailability;

    return masterAvailability.filter((row) =>
      [
        row.worker_id,
        row.date,
        row.preferred_shift,
        row.available ? "available" : "unavailable",
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [masterAvailability, resultsSearch]);

  const currentMasterTable = useMemo<MasterTableConfig>(() => {
    if (masterDetailView === "workers") {
      return {
        key: "workers",
        title: t("scheduler.boardUI.workers"),
        countLabel: `${filteredMasterWorkers.length} ${t("scheduler.boardUI.workers").toLowerCase()}`,
        columns: [
          { key: "worker_display_label", label: t("scheduler.admin.workerLabel"), width: "360px" },
          { key: "worker_code", label: t("scheduler.admin.workerNo"), width: "80px" },
          { key: "name", label: t("scheduler.admin.workerName"), width: "180px" },
          { key: "worker_type", label: t("scheduler.admin.type"), width: "110px" },
          { key: "employer", label: t("scheduler.admin.employer"), width: "130px" },
          { key: "permit_type", label: t("scheduler.admin.permitType"), width: "160px" },
          { key: "payment_type", label: t("scheduler.admin.paymentType"), width: "140px" },
          { key: "preferred_locations", label: t("scheduler.admin.preferredLocation"), width: "200px" },
          { key: "phone", label: t("scheduler.admin.phone"), width: "140px" },
          { key: "remark", label: t("scheduler.admin.remark"), width: "260px" },
          { key: "active", label: t("scheduler.workspace.status"), width: "120px" },
          { key: "__actions__", label: t("scheduler.workspace.actions"), width: "180px" },
        ],
        rows: filteredMasterWorkers.map((worker) => ({
          worker_id: worker.worker_id || t("scheduler.admin.na"),
          worker_display_label:
            worker.worker_display_label ||
            buildWorkerDisplayLabel({
              worker_type: worker.worker_type,
              name: worker.name,
              employer: worker.employer,
              permit_type: worker.permit_type,
              preferred_locations: worker.preferred_locations,
              remark: worker.remark,
            }) ||
            t("scheduler.admin.na"),
          worker_code: worker.worker_code || worker.worker_id || t("scheduler.admin.na"),
          name: worker.name || t("scheduler.admin.na"),
          worker_type: worker.worker_type || "",
          employer: worker.employer || t("scheduler.admin.na"),
          permit_type: worker.permit_type || t("scheduler.admin.na"),
          payment_type: worker.payment_type || t("scheduler.admin.na"),
          preferred_locations:
            (worker.preferred_locations || []).join(", ") || t("scheduler.admin.na"),
          phone: worker.phone || t("scheduler.admin.na"),
          remark: worker.remark || t("scheduler.admin.na"),
          active: worker.active ? "Active" : "Inactive",
          __actions__: "",
        })),
      };
    }

    if (masterDetailView === "outlets") {
      return {
        key: "outlets",
        title: t("scheduler.admin.outlets"),
        countLabel: `${filteredMasterRestaurants.length} ${t("scheduler.admin.outlets").toLowerCase()}`,
        columns: [
          { key: "restaurant_id", label: t("scheduler.admin.id"), width: "18%" },
          { key: "name", label: t("scheduler.admin.name"), width: "28%" },
          { key: "location", label: t("scheduler.admin.zone"), width: "24%" },
          { key: "priority", label: t("scheduler.admin.priority"), width: "15%" },
          { key: "active", label: t("scheduler.admin.active"), width: "15%" },
        ],
        rows: filteredMasterRestaurants.map((restaurant) => ({
          restaurant_id: restaurant.restaurant_id || t("scheduler.admin.na"),
          name: restaurant.name || t("scheduler.admin.na"),
          location: restaurant.location || t("scheduler.admin.na"),
          priority: restaurant.priority || t("scheduler.admin.na"),
          active: restaurant.active ? t("scheduler.admin.yes") : t("scheduler.admin.no"),
        })),
      };
    }

    if (masterDetailView === "requirements") {
      return {
        key: "requirements",
        title: t("scheduler.admin.requirements"),
        countLabel: `${filteredMasterRequirements.length} ${t("scheduler.admin.requirements").toLowerCase()}`,
        columns: [
          { key: "restaurant_id", label: t("scheduler.admin.outlet"), width: "22%" },
          { key: "date", label: t("scheduler.admin.date"), width: "20%" },
          { key: "shift", label: t("scheduler.boardUI.shift"), width: "18%" },
          { key: "required_workers", label: t("scheduler.admin.headcount"), width: "18%" },
          { key: "required_skill", label: t("scheduler.admin.skill"), width: "22%" },
        ],
        rows: filteredMasterRequirements.map((row) => ({
          restaurant_id: row.restaurant_id || t("scheduler.admin.na"),
          date: row.date || t("scheduler.admin.na"),
          shift: row.shift || t("scheduler.admin.na"),
          required_workers: String(row.required_workers ?? t("scheduler.admin.na")),
          required_skill: row.required_skill || t("scheduler.admin.na"),
        })),
      };
    }

    return {
      key: "availability",
      title: t("scheduler.admin.availability"),
      countLabel: `${filteredMasterAvailability.length} ${t("scheduler.admin.availabilityRecords")}`,
      columns: [
        { key: "worker_id", label: t("scheduler.boardUI.worker"), width: "24%" },
        { key: "date", label: t("scheduler.admin.date"), width: "24%" },
        { key: "available", label: t("scheduler.admin.available"), width: "20%" },
        { key: "preferred_shift", label: t("scheduler.admin.preferredShift"), width: "32%" },
      ],
      rows: filteredMasterAvailability.map((row) => ({
        worker_id: row.worker_id || t("scheduler.admin.na"),
        date: row.date || t("scheduler.admin.na"),
        available: row.available ? t("scheduler.admin.yes") : t("scheduler.admin.no"),
        preferred_shift: row.preferred_shift || t("scheduler.admin.na"),
      })),
    };
  }, [
    masterDetailView,
    filteredMasterWorkers,
    filteredMasterRestaurants,
    filteredMasterRequirements,
    filteredMasterAvailability,
    t,
  ]);

  const masterTotalPages = useMemo(() => {
    return Math.max(1, Math.ceil(currentMasterTable.rows.length / masterPageSize));
  }, [currentMasterTable.rows.length, masterPageSize]);

  const masterPaginatedRows = useMemo(() => {
    const startIndex = (masterCurrentPage - 1) * masterPageSize;
    return currentMasterTable.rows.slice(startIndex, startIndex + masterPageSize);
  }, [currentMasterTable.rows, masterCurrentPage, masterPageSize]);

  const masterPageStartItem = useMemo(() => {
    if (currentMasterTable.rows.length === 0) return 0;
    return (masterCurrentPage - 1) * masterPageSize + 1;
  }, [currentMasterTable.rows.length, masterCurrentPage, masterPageSize]);

  const masterPageEndItem = useMemo(() => {
    if (currentMasterTable.rows.length === 0) return 0;
    return Math.min(masterCurrentPage * masterPageSize, currentMasterTable.rows.length);
  }, [currentMasterTable.rows.length, masterCurrentPage, masterPageSize]);

  const visibleMasterPaginationItems = useMemo(() => {
    if (masterTotalPages <= 7) {
      return Array.from({ length: masterTotalPages }, (_, index) => index + 1);
    }

    if (masterCurrentPage <= 3) {
      return [1, 2, 3, 4, "ellipsis-right", masterTotalPages];
    }

    if (masterCurrentPage >= masterTotalPages - 2) {
      return [
        1,
        "ellipsis-left",
        masterTotalPages - 3,
        masterTotalPages - 2,
        masterTotalPages - 1,
        masterTotalPages,
      ];
    }

    return [
      1,
      "ellipsis-left",
      masterCurrentPage - 1,
      masterCurrentPage,
      masterCurrentPage + 1,
      "ellipsis-right",
      masterTotalPages,
    ];
  }, [masterCurrentPage, masterTotalPages]);

  useEffect(() => {
    if (!urlTenantId) return;
    setTenantId(urlTenantId);
  }, [urlTenantId]);

  const normalizedDateRange = useMemo(() => {
    return normalizeDateRange(scheduleStartDate, scheduleEndDate);
  }, [scheduleStartDate, scheduleEndDate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    resultsSearch,
    statusFilter,
    responseFilter,
    tenantId,
    normalizedDateRange.start,
    normalizedDateRange.end,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [pageSize]);

  useEffect(() => {
    setMasterCurrentPage(1);
  }, [
    resultsSearch,
    tenantId,
    normalizedDateRange.start,
    normalizedDateRange.end,
    masterDetailView,
  ]);

  useEffect(() => {
    setMasterCurrentPage(1);
  }, [masterPageSize]);

  useEffect(() => {
    if (masterCurrentPage > masterTotalPages) {
      setMasterCurrentPage(masterTotalPages);
    }
  }, [masterCurrentPage, masterTotalPages]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    setInlineEditMode("none");
    setInlineEditWorkerId("");
    setSelectedWorkerId("");
    resetWorkerForm();
  }, [tenantId, normalizedDateRange.start, normalizedDateRange.end, masterDetailView]);

const loadMasterData = useCallback(async () => {
  try {
    setMasterLoading(true);
    setMasterError("");

    const query = new URLSearchParams({
      tenant_id: tenantId,
      schedule_date: normalizedDateRange.start,
    });

    const resp = await fetch(`/api/scheduler/master?${query.toString()}`, {
      method: "GET",
      cache: "no-store",
    });

    const json = (await resp.json()) as SchedulerMasterApiResponse;

    if (!resp.ok || !json.ok || !json.payload) {
      throw new Error(json.reason || t("scheduler.admin.failedToLoadMasterData"));
    }

    setMasterRestaurants(json.payload.restaurants || []);
    setMasterWorkers(json.payload.workers || []);
    setMasterAvailability(json.payload.availability || []);
    setMasterShiftRequirements(json.payload.shift_requirements || []);
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : t("scheduler.admin.failedToLoadMasterData");

    setMasterError(message);
    setMasterRestaurants([]);
    setMasterWorkers([]);
    setMasterAvailability([]);
    setMasterShiftRequirements([]);
  } finally {
    setMasterLoading(false);
  }
}, [tenantId, normalizedDateRange.start, t]);

  useEffect(() => {
    void loadMasterData();
  }, [loadMasterData]);

  useEffect(() => {
    if (masterDetailView !== "workers") {
      setSelectedWorkerId("");
    }
  }, [masterDetailView]);

  useEffect(() => {
    setSelectedWorkerId("");
  }, [tenantId, normalizedDateRange.start, normalizedDateRange.end]);

  useEffect(() => {
    setSelectedWorkerId("");
  }, [resultsSearch, masterCurrentPage, masterPageSize]);

const loadResults = useCallback(async () => {
  try {
    setResultsLoading(true);
    setRunError("");

    const query = new URLSearchParams({
      tenant_id: tenantId,
      start_date: normalizedDateRange.start,
      end_date: normalizedDateRange.end,
    });

    const resp = await fetch(`/api/scheduler/results?${query.toString()}`, {
      method: "GET",
      cache: "no-store",
    });

    const json = (await resp.json()) as SchedulerResultsApiResponse;

    if (!resp.ok || !json.ok) {
      throw new Error(json.reason || t("scheduler.admin.failedToLoadResults"));
    }

    setResultsRows(Array.isArray(json.schedule_rows) ? json.schedule_rows : []);
    setRightPanelMode("results");
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : t("scheduler.admin.failedToLoadResults");
    setRunError(message);
    setResultsRows([]);
  } finally {
    setResultsLoading(false);
  }
}, [tenantId, normalizedDateRange.start, normalizedDateRange.end, t]);

  useEffect(() => {
    if (view !== "admin") return;
    if (rightPanelMode !== "results") return;

    void loadResults();
  }, [loadResults, view, rightPanelMode]);

  async function loadWorkspaceSchedule(scheduleDate: string) {
    try {
      setRunLoading(true);
      setRunError("");

      const resp = await fetch("/api/scheduler/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantId,
          schedule_date: scheduleDate,
        }),
      });

      const json = (await resp.json()) as SchedulerApiResponse;

      if (!resp.ok || !json.ok || !json.output_json) {
        throw new Error(json.reason || t("scheduler.admin.failedToGenerateSchedule"));
      }

      setWorkspaceOutput(json.output_json);
      setView("workspace");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("scheduler.admin.failedToGenerateSchedule");
      setRunError(message);
    } finally {
      setRunLoading(false);
    }
  }

  async function onGenerateSchedule() {
    await loadWorkspaceSchedule(normalizedDateRange.start);
  }

  async function onToggleResults() {
    if (rightPanelMode === "results") {
      setRightPanelMode("master");
      setMasterDetailView("workers");
      return;
    }

    await loadResults();
  }

  function openMasterDetail(detailView: MasterDetailView) {
    setRightPanelMode("master");
    setMasterDetailView(detailView);
  }

  function onAddWorker() {
    setInlineEditMode("add");
    setInlineEditWorkerId("");
    setSelectedWorkerId("");
    setMasterCurrentPage(1);

setWorkerFormState({
  worker_id:
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `worker_${Date.now()}`,
  worker_code: generateNextWorkerCode(masterWorkers),
  name: "",
  worker_type: "FT",
  phone: "",
  employer: "",
  permit_type: "",
  payment_type: "",
  gender: "",
  preferredLanguage: "",
  joinDate: "",
  endDate: "",
  preferred_locations: "",
  remark: "",
  active: true,
  fixedAssignmentSlots: [],
});
  }

  function onEditSelectedWorker() {
    if (!selectedWorkerId) return;

    const worker = masterWorkers.find((item) => item.worker_id === selectedWorkerId);
    if (!worker) return;

    setInlineEditMode("edit");
    setInlineEditWorkerId(worker.worker_id);

    setWorkerFormState({
      worker_id: worker.worker_id || "",
      worker_code: worker.worker_code || generateNextWorkerCode(masterWorkers),
      name: worker.name || "",
      worker_type: worker.worker_type || "FT",
      phone: worker.phone || "",
      employer: worker.employer || "",
      permit_type: worker.permit_type || "",
      payment_type: worker.payment_type || "",
      gender: worker.gender || "",
      preferredLanguage: worker.preferredLanguage || worker.preferred_language || "",
      joinDate: worker.joinDate || worker.join_date || "",
      endDate: worker.endDate || worker.end_date || "",
      preferred_locations: (worker.preferred_locations || []).join(", "),
      remark: worker.remark || "",
      active: worker.active ?? true,
      fixedAssignmentSlots: [],
    });
  }

  async function onDeleteSelectedWorker() {
    if (!selectedWorkerId) return;

    const worker = masterWorkers.find((item) => item.worker_id === selectedWorkerId);
    const confirmed = window.confirm(
      t("scheduler.admin.deleteWorkerConfirm").replace(
        "{name}",
        worker?.name || selectedWorkerId
      )
    );

    if (!confirmed) return;

    try {
      setWorkerFormLoading(true);
      setMasterError("");

      const payload: SchedulerWorkerDeleteRequest = {
        tenant_id: tenantId,
        worker_id: selectedWorkerId,
      };

      const resp = await fetch("/api/scheduler/master/worker/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = (await resp.json()) as SchedulerWorkerMutationApiResponse;

      if (!resp.ok || !json.ok) {
        throw new Error(json.reason || t("scheduler.admin.failedToDeleteWorker"));
      }

      await loadMasterData();

      setSelectedWorkerId("");
      setInlineEditMode("none");
      setInlineEditWorkerId("");
      resetWorkerForm();
      setMasterCurrentPage(1);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("scheduler.admin.failedToDeleteWorker");
      setMasterError(message);
    } finally {
      setWorkerFormLoading(false);
    }
  }

  function handleSharedDateRangeChange(start: string, end: string) {
    const nextRange = normalizeDateRange(start, end);

    setScheduleStartDate(nextRange.start);
    setScheduleEndDate(nextRange.end);
    setRightPanelMode("results");
    setMasterDetailView("workers");
    setResultsRows([]);

    if (view === "workspace") {
      void loadWorkspaceSchedule(nextRange.start);
    }
  }

  if (view === "workspace" && workspaceOutput) {
    return (
      <div className="h-full flex flex-col">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold">
              {t("scheduler.admin.workspaceTitle")}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {t("scheduler.admin.workspaceDescription")}
            </div>
          </div>

          <button
            type="button"
            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900/30"
            onClick={() => setView("admin")}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">
              {t("scheduler.admin.backToAdmin")}
            </span>
          </button>
        </div>

        <div className="flex-1 min-h-0">
          <SchedulerWorkspaceView
            outputJson={workspaceOutput}
            tenantId={tenantId}
            startDate={scheduleStartDate}
            endDate={scheduleEndDate}
            onDateRangeChange={handleSharedDateRangeChange}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold">
            {t("scheduler.admin.title")}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {t("scheduler.admin.description")}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          <button
            type="button"
            onClick={onToggleResults}
            disabled={
              resultsLoading ||
              (rightPanelMode === "master" &&
                masterDetailView === "workers" &&
                inlineEditMode !== "none")
            }
            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowLeftRight className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">
              {resultsLoading
                ? t("scheduler.admin.loading")
                : rightPanelMode === "results"
                  ? t("scheduler.admin.viewMasterData")
                  : t("scheduler.admin.viewSchedulesTable")}
            </span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 p-4">
        <div className="grid h-full grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)] gap-4 xl:items-stretch">
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-visible">
              <div className="py-3 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="text-sm font-semibold">
                  {t("scheduler.workspace.config")}
                </div>
              </div>

              <div className="p-4 space-y-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-2">
                      {t("scheduler.workspace.tenant")}
                    </label>

                    {tenantLocked ? (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm font-medium">
                            {getTenantLabel(tenantId)}
                          </div>
                          <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
                            {t("scheduler.workspace.locked")}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <select
                        value={tenantId}
                        disabled={
                          rightPanelMode === "master" &&
                          masterDetailView === "workers" &&
                          inlineEditMode !== "none"
                        }
                        onChange={(e) => {
                          const nextTenantId = e.target.value;
                          setTenantId(nextTenantId);
                          setRightPanelMode("results");
                          setMasterDetailView("workers");
                          setResultsRows([]);
                        }}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {TENANT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs text-slate-500 mb-2">
                      {t("scheduler.workspace.dateRange")}
                    </label>

                    <div className={isWorkerInlineEditing ? "pointer-events-none opacity-60" : ""}>
                      <SchedulerDateRangePicker
                        startDate={scheduleStartDate}
                        endDate={scheduleEndDate}
                        onChange={handleSharedDateRangeChange}
                      />
                    </div>

                    <div className="mt-2 text-[11px] text-slate-500">
                      {t("scheduler.admin.defaultRangeHelper")}
                    </div>

                    <button
                      type="button"
                      onClick={onGenerateSchedule}
                      disabled={runLoading}
                      className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" />
                      {runLoading
                        ? t("scheduler.admin.generating")
                        : t("scheduler.admin.generateSchedule")}
                    </button>
                  </div>
                </div>

                {runError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                    {runError}
                  </div>
                ) : null}

                {masterError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                    {masterError}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden">
              <div className="py-3 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center">
                <div className="text-sm font-semibold">
                  {t("scheduler.admin.scheduleStatus")}
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className={scheduleStatusRowClass("neutral")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t("scheduler.boardUI.assigned")}
                  </span>
                  <span className={scheduleStatusCountClass("neutral")}>
                    {weekSummary.assigned}
                  </span>
                </div>

                <div className={scheduleStatusRowClass("pending")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t("scheduler.admin.pending")}
                  </span>
                  <span className={scheduleStatusCountClass("pending")}>
                    {weekSummary.pending}
                  </span>
                </div>

                <div className={scheduleStatusRowClass("confirmed")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t("scheduler.admin.confirmed")}
                  </span>
                  <span className={scheduleStatusCountClass("confirmed")}>
                    {weekSummary.confirmed}
                  </span>
                </div>

                <div className={scheduleStatusRowClass("declined")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t("scheduler.admin.declined")}
                  </span>
                  <span className={scheduleStatusCountClass("declined")}>
                    {weekSummary.declined}
                  </span>
                </div>

                <div className={scheduleStatusRowClass("open")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t("scheduler.boardUI.openShifts")}
                  </span>
                  <span className={scheduleStatusCountClass("open")}>
                    {weekSummary.openShifts}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden">
              <div className="px-3 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-sm font-semibold">
                  {t("scheduler.admin.masterData")}
                </div>
              </div>

              <div className="p-4 space-y-2 text-sm">
                <button
                  type="button"
                  disabled={isWorkerInlineEditing}
                  onClick={() => openMasterDetail("workers")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white px-4 py-2.5 text-left hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t("scheduler.boardUI.workers")}
                  </span>
                  <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                    {masterLoading ? "..." : masterWorkers.length}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isWorkerInlineEditing}
                  onClick={() => openMasterDetail("outlets")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white px-4 py-2.5 text-left hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t("scheduler.admin.outlets")}
                  </span>
                  <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                    {masterLoading ? "..." : masterRestaurants.length}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isWorkerInlineEditing}
                  onClick={() => openMasterDetail("requirements")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white px-4 py-2.5 text-left hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t("scheduler.admin.requirements")}
                  </span>
                  <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                    {masterLoading ? "..." : masterShiftRequirements.length}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isWorkerInlineEditing}
                  onClick={() => openMasterDetail("availability")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white px-4 py-2.5 text-left hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {t("scheduler.admin.availability")}
                  </span>
                  <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                    {masterLoading ? "..." : masterAvailability.length}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="min-w-0 self-stretch rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden flex flex-col min-h-0">
            <div className="py-3 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="text-sm font-semibold">
                {rightPanelMode === "master"
                  ? `${t("scheduler.admin.masterData")} · ${currentMasterTable.title}`
                  : t("scheduler.admin.schedulesTable")}
              </div>
            </div>

            <div className="border-b border-slate-200 dark:border-slate-800">
              <div className="px-4 py-4 flex flex-col gap-2">
                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
                  <div className="flex flex-1 items-center gap-3 flex-wrap">
                    <div className="relative min-w-[260px] flex-1 max-w-[520px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={resultsSearch}
                        disabled={
                          rightPanelMode === "master" &&
                          masterDetailView === "workers" &&
                          inlineEditMode !== "none"
                        }
                        onChange={(e) => {
                          setResultsSearch(e.target.value);
                          setCurrentPage(1);
                          setMasterCurrentPage(1);
                        }}
                        placeholder={
                          rightPanelMode === "master"
                            ? t("scheduler.admin.searchMasterData")
                            : t("scheduler.admin.searchWorkersOutlet")
                        }
                        className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 pl-10 pr-3 text-sm text-slate-700 dark:text-slate-200 outline-none disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </div>

                    {rightPanelMode === "results" ? (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-500">
                            {t("scheduler.workspace.status")}:
                          </span>
                          <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="h-11 min-w-[150px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-700 dark:text-slate-200 outline-none"
                          >
                            <option value="all">{t("scheduler.workspace.all")}</option>
                            <option value="assigned">{t("scheduler.boardUI.assigned")}</option>
                            <option value="open">{t("scheduler.boardUI.openShift")}</option>
                          </select>
                        </div>

                        <select
                          value={responseFilter}
                          onChange={(e) => setResponseFilter(e.target.value)}
                          className="h-11 min-w-[170px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-700 dark:text-slate-200 outline-none"
                        >
                          <option value="all">{t("scheduler.admin.allResponse")}</option>
                          <option value="pending">{t("scheduler.admin.pending")}</option>
                          <option value="confirmed">{t("scheduler.admin.confirmed")}</option>
                          <option value="declined">{t("scheduler.admin.declined")}</option>
                        </select>
                      </>
                    ) : null}
                  </div>

                  {rightPanelMode === "master" && masterDetailView === "workers" ? (
                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={onAddWorker}
                        disabled={inlineEditMode !== "none" || workerFormLoading}
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus className="h-4 w-4" />
                        {t("scheduler.admin.addWorker")}
                      </button>

                      <button
                        type="button"
                        onClick={onEditSelectedWorker}
                        disabled={!selectedWorkerId || inlineEditMode !== "none" || workerFormLoading}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Pencil className="h-4 w-4" />
                        {t("scheduler.admin.editSelected")}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          void onDeleteSelectedWorker();
                        }}
                        disabled={!selectedWorkerId || inlineEditMode !== "none" || workerFormLoading}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-200 bg-white px-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        {t("scheduler.admin.delete")}
                      </button>
                    </div>
                  ) : null}
                </div>

                {rightPanelMode === "master" ? (
                  <div className="flex items-end justify-between gap-3 pt-4 pb-2">
                    <div className="flex flex-wrap items-center gap-3 overflow-visible">
                      {MASTER_TABS.map((tab) => {
                        const isActive = masterDetailView === tab.key;
                        const count =
                          tab.key === "workers"
                            ? masterWorkers.length
                            : tab.key === "outlets"
                              ? masterRestaurants.length
                              : tab.key === "requirements"
                                ? masterShiftRequirements.length
                                : masterAvailability.length;

                        return (
                          <button
                            key={tab.key}
                            type="button"
                            disabled={masterDetailView === "workers" && inlineEditMode !== "none"}
                            onClick={() => {
                              setMasterDetailView(tab.key);
                              setMasterCurrentPage(1);
                            }}
                            className={[
                              "relative inline-flex items-center gap-2 pb-1 text-sm whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                              isActive
                                ? "font-semibold text-slate-900 dark:text-slate-100"
                                : "font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200",
                            ].join(" ")}
                          >
                            <span>{t(tab.labelKey)}</span>
                            <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                              {count}
                            </span>
                            {isActive ? (
                              <span className="absolute inset-x-0 -bottom-[9px] h-0.5 rounded-full bg-blue-600" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    <div className="shrink-0 text-sm text-slate-500">
                      {t("scheduler.pagination.showing")} {currentMasterTable.countLabel}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-end justify-between gap-3 pt-4 pb-2">
                    <div className="flex flex-wrap items-center gap-3 overflow-visible">
                      {responseTabItems.map((tab) => {
                        const isActive =
                          (tab.key === "all" && responseFilter === "all") ||
                          responseFilter === tab.key;

                        return (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => handleResponseTabClick(tab.key)}
                            className={[
                              "relative inline-flex items-center gap-2 pb-1 text-sm whitespace-nowrap transition-colors",
                              isActive
                                ? "font-semibold text-slate-900 dark:text-slate-100"
                                : "font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200",
                            ].join(" ")}
                          >
                            <span>{tab.label}</span>
                            <span className={responseTabBadgeClass(tab.key, isActive)}>
                              {tab.count}
                            </span>
                            {isActive ? (
                              <span className="absolute inset-x-0 -bottom-[9px] h-0.5 rounded-full bg-blue-600" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    <div className="shrink-0 text-sm text-slate-500">
                      {t("scheduler.pagination.showing")} {filteredResultsRows.length} {t("scheduler.admin.schedules")}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 flex-1 min-h-0">
              {rightPanelMode === "master" ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/40 overflow-hidden h-full flex flex-col min-h-0">
                  <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto">
                    <table className="min-w-[2300px] table-fixed text-sm border-collapse">
                      <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                        <tr className="border-b border-slate-200 dark:border-slate-800">
                          {currentMasterTable.columns.map((column) => {
                            const isActionsColumn = column.key === "__actions__";

                            return (
                              <th
                                key={column.key}
                                style={{ width: column.width, minWidth: column.width }}
                                className={[
                                  "px-4 py-3 text-left",
                                  isActionsColumn
                                    ? "sticky right-0 z-30 bg-slate-50 dark:bg-slate-900/40 shadow-[-1px_0_0_0_rgba(226,232,240,1)]"
                                    : "",
                                ].join(" ")}
                              >
                                {column.label}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>

                      <tbody>
                        {masterDetailView === "workers" && inlineEditMode === "add" ? (
                          <tr className="border-b border-slate-200 bg-blue-50/60 align-top">
                            {currentMasterTable.columns.map((column) => (
                              <td
                                key={`add-row-${column.key}`}
                                style={{ width: column.width, minWidth: column.width }}
                                className={[
                                  "px-2 py-3 align-middle text-slate-700 dark:text-slate-200",
                                  column.key === "__actions__"
                                    ? "sticky right-0 z-20 bg-blue-50/60 shadow-[-1px_0_0_0_rgba(226,232,240,1)]"
                                    : "",
                                ].join(" ")}
                              >
                                {renderInlineWorkerCell(column.key, workerFormState.worker_id)}
                              </td>
                            ))}
                          </tr>
                        ) : null}

                        {masterPaginatedRows.length > 0 ? (
                          masterPaginatedRows.map((row, index) => {
                            const rowWorkerId = String(row.worker_id ?? "");
                            const isSelectableWorkersTable = masterDetailView === "workers";
                            const isSelected =
                              isSelectableWorkersTable &&
                              selectedWorkerId &&
                              selectedWorkerId === rowWorkerId;

                            const isEditingRow =
                              masterDetailView === "workers" &&
                              inlineEditMode === "edit" &&
                              inlineEditWorkerId === rowWorkerId;

                            return (
                              <tr
                                key={`${masterDetailView}-${index}`}
                                onClick={
                                  isSelectableWorkersTable && inlineEditMode === "none"
                                    ? () => {
                                        setSelectedWorkerId(rowWorkerId);
                                      }
                                    : undefined
                                }
                                className={[
                                  "border-b border-slate-200 dark:border-slate-800",
                                  isSelectableWorkersTable && inlineEditMode === "none"
                                    ? "transition-colors cursor-pointer"
                                    : "",
                                  isEditingRow ? "bg-blue-50/80 ring-1 ring-blue-200" : "",
                                  isSelectableWorkersTable && isSelected && !isEditingRow ? "bg-blue-50/80" : "",
                                  isSelectableWorkersTable && !isSelected && !isEditingRow && inlineEditMode === "none"
                                    ? "hover:bg-slate-50"
                                    : "",
                                ].join(" ")}
                              >
                                {currentMasterTable.columns.map((column) => {
                                  const cellValue = String(row[column.key] ?? t("scheduler.admin.na"));
                                  const isLongTextColumn =
                                    column.key === "worker_display_label" ||
                                    column.key === "name" ||
                                    column.key === "preferred_locations" ||
                                    column.key === "remark";

                                  return (
                                    <td
                                      key={column.key}
                                      style={{ width: column.width, minWidth: column.width }}
                                      className={[
                                        "px-4 py-3 align-middle whitespace-nowrap text-slate-700 dark:text-slate-200",
                                        column.key === "__actions__"
                                          ? isEditingRow
                                            ? "sticky right-0 z-20 bg-blue-50/60 shadow-[-1px_0_0_0_rgba(226,232,240,1)]"
                                            : isSelected
                                              ? "sticky right-0 z-20 bg-blue-50/80 shadow-[-1px_0_0_0_rgba(226,232,240,1)]"
                                              : "sticky right-0 z-20 bg-white dark:bg-slate-950/40 shadow-[-1px_0_0_0_rgba(226,232,240,1)]"
                                          : "",
                                      ].join(" ")}
                                      title={!isEditingRow ? cellValue : undefined}
                                    >
                                      {column.key === "__actions__" ? (
                                        renderInlineWorkerCell("__actions__", rowWorkerId)
                                      ) : isEditingRow ? (
                                        renderInlineWorkerCell(column.key, rowWorkerId)
                                      ) : column.key === "worker_type" ? (
                                        workerTypeBadge(cellValue, t)
                                      ) : column.key === "active" ? (
                                        activeBadge(cellValue)
                                      ) : isLongTextColumn ? (
                                        <div className="truncate" title={cellValue}>
                                          {cellValue}
                                        </div>
                                      ) : (
                                        cellValue
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })
                        ) : inlineEditMode === "add" && masterDetailView === "workers" ? null : (
                          <tr>
                            <td
                              colSpan={currentMasterTable.columns.length}
                              className="px-4 py-6 text-slate-500"
                            >
                              {t("scheduler.admin.noMasterDataMatch")}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-4 py-3">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span>
                        {t("scheduler.pagination.showing")} {masterPageStartItem}–{masterPageEndItem} {t("scheduler.header.of")} {currentMasterTable.rows.length}
                      </span>

                      <select
                        value={masterPageSize}
                        disabled={masterDetailView === "workers" && inlineEditMode !== "none"}
                        onChange={(e) => setMasterPageSize(Number(e.target.value))}
                        className="h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 text-sm text-slate-700 dark:text-slate-200 outline-none disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <option value={10}>10</option>
                        <option value={15}>15</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={masterCurrentPage === 1 || (masterDetailView === "workers" && inlineEditMode !== "none")}
                        onClick={() => setMasterCurrentPage((prev) => Math.max(1, prev - 1))}
                        className="inline-flex h-8 items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        ← {t("scheduler.pagination.previous")}
                      </button>

                      {visibleMasterPaginationItems.map((item, index) => {
                        if (typeof item !== "number") {
                          return (
                            <span
                              key={`${item}-${index}`}
                              className="inline-flex h-8 min-w-8 items-center justify-center px-1 text-sm text-slate-400"
                            >
                              ...
                            </span>
                          );
                        }

                        return (
                          <button
                            key={item}
                            type="button"
                            disabled={masterDetailView === "workers" && inlineEditMode !== "none"}
                            onClick={() => setMasterCurrentPage(item)}
                            className={
                              item === masterCurrentPage
                                ? "inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-blue-600 px-2 text-sm font-medium text-white"
                                : "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                            }
                          >
                            {item}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        disabled={masterCurrentPage === masterTotalPages || (masterDetailView === "workers" && inlineEditMode !== "none")}
                        onClick={() =>
                          setMasterCurrentPage((prev) => Math.min(masterTotalPages, prev + 1))
                        }
                        className="inline-flex h-8 items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {t("scheduler.pagination.next")} →
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/40 overflow-hidden h-full flex flex-col min-h-0">
                  <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto">
                    <table className="w-full table-fixed text-sm border-collapse">
                      <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                        <tr className="border-b border-slate-200 dark:border-slate-800">
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">
                            {t("scheduler.admin.restaurant")}
                          </th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">
                            {t("scheduler.admin.date")}
                          </th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">
                            {t("scheduler.boardUI.shift")}
                          </th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">
                            {t("scheduler.boardUI.worker")}
                          </th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">
                            {t("scheduler.admin.response")}
                          </th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">
                            {t("scheduler.workspace.actions")}
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {paginatedResultsRows.length > 0 ? (
                          paginatedResultsRows.map((row, index) => (
                            <tr
                              key={`${row.restaurant_id}-${row.date}-${row.shift}-${row.worker_id || "none"}-${index}`}
                              className="border-b border-slate-200 dark:border-slate-800 align-middle"
                            >
                              <td className="px-4 py-2">
                                <div className="font-semibold text-slate-900 dark:text-slate-100">
                                  {row.restaurant_name || t("scheduler.admin.na")}
                                </div>
                                <div className="mt-0.5 text-sm text-slate-500">
                                  {row.restaurant_id || t("scheduler.admin.na")}
                                </div>
                              </td>

                              <td className="px-4 py-3.5 text-slate-700 dark:text-slate-200">
                                {row.date || t("scheduler.admin.na")}
                              </td>

                              <td className="px-4 py-3.5 text-slate-700 dark:text-slate-200">
                                {row.shift || t("scheduler.admin.na")}
                              </td>

                              <td className="px-4 py-2">
                                <div className="font-semibold text-slate-900 dark:text-slate-100">
                                  {row.worker_name || t("scheduler.admin.na")}
                                </div>
                                <div className="text-sm text-slate-500">
                                  {row.worker_phone || t("scheduler.admin.na")}
                                </div>
                              </td>

                              <td className="px-4 py-2 align-middle">
                                <span className={responseBadge(row.worker_response || "pending")}>
                                  {(row.worker_response || "pending") === "confirmed"
                                    ? t("scheduler.admin.confirmed")
                                    : (row.worker_response || "pending") === "declined"
                                      ? t("scheduler.admin.declined")
                                      : t("scheduler.admin.pending")}
                                </span>
                              </td>

                              <td className="px-4 py-2 align-middle">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-slate-50"
                                  >
                                    <RefreshCw className="h-4 w-4" />
                                    {t("scheduler.admin.resend")}
                                  </button>

                                  <button
                                    type="button"
                                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                  >
                                    <Pencil className="h-4 w-4" />
                                    {t("scheduler.admin.change")}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td className="px-4 py-6 text-slate-500" colSpan={6}>
                              {t("scheduler.admin.noAssignmentsMatch")}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-4 py-3">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span>
                        {t("scheduler.pagination.showing")} {pageStartItem}–{pageEndItem} {t("scheduler.header.of")} {filteredResultsRows.length}
                      </span>

                      <select
                        value={pageSize}
                        onChange={(e) => setPageSize(Number(e.target.value))}
                        className="h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 text-sm text-slate-700 dark:text-slate-200 outline-none"
                      >
                        <option value={10}>10</option>
                        <option value={15}>15</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                        className="inline-flex h-8 items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        ← {t("scheduler.pagination.previous")}
                      </button>

                      {visiblePaginationItems.map((item, index) => {
                        if (typeof item !== "number") {
                          return (
                            <span
                              key={`${item}-${index}`}
                              className="inline-flex h-8 min-w-8 items-center justify-center px-1 text-sm text-slate-400"
                            >
                              ...
                            </span>
                          );
                        }

                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setCurrentPage(item)}
                            className={
                              item === currentPage
                                ? "inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-blue-600 px-2 text-sm font-medium text-white"
                                : "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30"
                            }
                          >
                            {item}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                        className="inline-flex h-8 items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {t("scheduler.pagination.next")} →
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}