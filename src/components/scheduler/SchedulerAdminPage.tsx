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
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import { Search, Plus, ArrowLeftRight, RefreshCw, Pencil, Trash2, Check, X, ArrowLeft } from "lucide-react";
import SchedulerWorkspaceView from "./SchedulerWorkspaceView";
import SchedulerDateRangePicker from "./ui/SchedulerDateRangePicker";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";

const TENANT_OPTIONS = [
  { value: "infinix", label: "Infinix" },
  { value: "demo", label: "Demo" },
  { value: "alphaxtec", label: "AlphaXtec" },
] as const;

const MASTER_TABS: Array<{
  key: MasterDetailView;
  label: string;
}> = [
    { key: "workers", label: "Workers" },
    { key: "outlets", label: "Outlets" },
    { key: "requirements", label: "Requirements" },
    { key: "availability", label: "Availability" },
  ];

type MasterDetailView =
  | "workers"
  | "outlets"
  | "requirements"
  | "availability";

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

function resolveTenantIdFromUrl(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const params = new URLSearchParams(window.location.search);
  return (params.get("tenant") || "").trim().toLowerCase();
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

function summaryCardClass(isActive: boolean): string {
  return [
    "w-full rounded-xl border p-3 text-left cursor-pointer transition-all",
    isActive
      ? "border-blue-300 bg-blue-50 shadow-sm"
      : "border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 hover:bg-slate-50 dark:hover:bg-slate-900/30",
  ].join(" ");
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

function statusBadge(status: string) {
  const base =
    "px-2 py-1 rounded-full text-xs font-medium border inline-flex items-center";

  switch (status) {
    case "assigned":
      return `${base} border-blue-200 bg-blue-50 text-blue-700`;
    case "open":
      return `${base} border-slate-200 bg-slate-100 text-slate-600`;
    default:
      return `${base} border-slate-200 bg-slate-100 text-slate-600`;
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

function toTitleCase(value: string): string {
  if (!value.trim()) return value;
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function toUpperCaseLabel(value: string): string {
  if (!value.trim()) return value;
  return value.toUpperCase();
}

function workerTypeBadge(type: string) {
  const normalized = (type || "").toLowerCase();

  if (
    normalized === "ft" ||
    normalized === "full_time" ||
    normalized === "full-time" ||
    normalized === "full time"
  ) {
    return (
      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
        Full Time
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
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
        Part Time
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
      {type || "—"}
    </span>
  );
}

export default function SchedulerAdminPage() {
  const urlTenantId = useMemo(() => resolveTenantIdFromUrl(), []);
  const tenantLocked = Boolean(urlTenantId);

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

  const [editingInlineWorkerId, setEditingInlineWorkerId] = useState<string>("");
  const [inlineWorkerName, setInlineWorkerName] = useState<string>("");
  const [inlineWorkerType, setInlineWorkerType] = useState<string>("FT");
  const [inlineWorkerPhone, setInlineWorkerPhone] = useState<string>("");
  const [inlineWorkerZones, setInlineWorkerZones] = useState<string>("");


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
        label: "All",
        count: resultsRows.length,
      },
      {
        key: "pending",
        label: "Pending",
        count: weekSummary.pending,
      },
      {
        key: "confirmed",
        label: "Confirmed",
        count: weekSummary.confirmed,
      },
      {
        key: "declined",
        label: "Declined",
        count: weekSummary.declined,
      },
    ] as const;
  }, [resultsRows.length, weekSummary.pending, weekSummary.confirmed, weekSummary.declined]);

  function handleResponseTabClick(tabKey: "all" | "pending" | "confirmed" | "declined") {
    setResponseFilter(tabKey);
    setCurrentPage(1);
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
        worker.name,
        worker.worker_type,
        worker.phone,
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
        title: "Workers",
        countLabel: `${filteredMasterWorkers.length} workers`,
        columns: [
          { key: "worker_id", label: "Worker ID", width: "16%" },
          { key: "name", label: "Worker Name", width: "22%" },
          { key: "worker_type", label: "Type", width: "14%" },
          { key: "preferred_locations", label: "Zone", width: "22%" },
          { key: "phone", label: "Phone", width: "14%" },
          { key: "__actions__", label: "Actions", width: "12%" },
        ],
        rows: filteredMasterWorkers.map((worker) => ({
          worker_id: worker.worker_id || "—",
          name: worker.name || "—",
          worker_type: worker.worker_type || "",
          preferred_locations:
            (worker.preferred_locations || []).join(", ") || "—",
          phone: worker.phone || "—",
          __actions__: "",
        })),
      };
    }

    if (masterDetailView === "outlets") {
      return {
        key: "outlets",
        title: "Outlets",
        countLabel: `${filteredMasterRestaurants.length} outlets`,
        columns: [
          { key: "restaurant_id", label: "ID", width: "18%" },
          { key: "name", label: "Name", width: "28%" },
          { key: "location", label: "Zone", width: "24%" },
          { key: "priority", label: "Priority", width: "15%" },
          { key: "active", label: "Active", width: "15%" },
        ],
        rows: filteredMasterRestaurants.map((restaurant) => ({
          restaurant_id: restaurant.restaurant_id || "—",
          name: restaurant.name || "—",
          location: restaurant.location || "—",
          priority: restaurant.priority || "—",
          active: restaurant.active ? "Yes" : "No",
        })),
      };
    }

    if (masterDetailView === "requirements") {
      return {
        key: "requirements",
        title: "Requirements",
        countLabel: `${filteredMasterRequirements.length} requirements`,
        columns: [
          { key: "restaurant_id", label: "Outlet", width: "22%" },
          { key: "date", label: "Date", width: "20%" },
          { key: "shift", label: "Shift", width: "18%" },
          { key: "required_workers", label: "Headcount", width: "18%" },
          { key: "required_skill", label: "Skill", width: "22%" },
        ],
        rows: filteredMasterRequirements.map((row) => ({
          restaurant_id: row.restaurant_id || "—",
          date: row.date || "—",
          shift: row.shift || "—",
          required_workers: String(row.required_workers ?? "—"),
          required_skill: row.required_skill || "—",
        })),
      };
    }

    return {
      key: "availability",
      title: "Availability",
      countLabel: `${filteredMasterAvailability.length} availability records`,
      columns: [
        { key: "worker_id", label: "Worker", width: "24%" },
        { key: "date", label: "Date", width: "24%" },
        { key: "available", label: "Available", width: "20%" },
        { key: "preferred_shift", label: "Preferred Shift", width: "32%" },
      ],
      rows: filteredMasterAvailability.map((row) => ({
        worker_id: row.worker_id || "—",
        date: row.date || "—",
        available: row.available ? "Yes" : "No",
        preferred_shift: row.preferred_shift || "—",
      })),
    };
  }, [
    masterDetailView,
    filteredMasterWorkers,
    filteredMasterRestaurants,
    filteredMasterRequirements,
    filteredMasterAvailability,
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
    let cancelled = false;

    async function loadMasterData() {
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
          throw new Error(json.reason || "Failed to load scheduler master data.");
        }

        if (cancelled) return;

        setMasterRestaurants(json.payload.restaurants || []);
        setMasterWorkers(json.payload.workers || []);
        setMasterAvailability(json.payload.availability || []);
        setMasterShiftRequirements(json.payload.shift_requirements || []);
      } catch (err: unknown) {
        if (cancelled) return;

        const message =
          err instanceof Error
            ? err.message
            : "Failed to load scheduler master data.";

        setMasterError(message);
        setMasterRestaurants([]);
        setMasterWorkers([]);
        setMasterAvailability([]);
        setMasterShiftRequirements([]);
      } finally {
        if (!cancelled) {
          setMasterLoading(false);
        }
      }
    }

    void loadMasterData();

    return () => {
      cancelled = true;
    };
  }, [tenantId, normalizedDateRange.start]);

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

  async function loadResults() {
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
        throw new Error(json.reason || "Failed to load scheduler results.");
      }

      setResultsRows(Array.isArray(json.schedule_rows) ? json.schedule_rows : []);
      setRightPanelMode("results");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load scheduler results.";
      setRunError(message);
      setResultsRows([]);
    } finally {
      setResultsLoading(false);
    }
  }

  useEffect(() => {
    if (view !== "admin") return;
    if (rightPanelMode !== "results") return;
    void loadResults();
  }, [tenantId, normalizedDateRange.start, normalizedDateRange.end, view, rightPanelMode]);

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
        throw new Error(json.reason || "Failed to generate schedule.");
      }

      setWorkspaceOutput(json.output_json);
      setView("workspace");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to generate schedule.";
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
    console.log("[scheduler/admin] Add Worker clicked");
  }

  function onEditSelectedWorker() {
    if (!selectedWorkerId) return;

    const worker = masterWorkers.find((item) => item.worker_id === selectedWorkerId);
    if (!worker) return;

    setSelectedWorkerId(worker.worker_id || "");
    setEditingInlineWorkerId(worker.worker_id || "");
    setInlineWorkerName(worker.name || "");
    setInlineWorkerType(worker.worker_type || "FT");
    setInlineWorkerPhone(worker.phone || "");
    setInlineWorkerZones((worker.preferred_locations || []).join(", "));
  }

  function onCancelInlineEdit() {
    setEditingInlineWorkerId("");
    setInlineWorkerName("");
    setInlineWorkerType("FT");
    setInlineWorkerPhone("");
    setInlineWorkerZones("");
  }

  function onSaveInlineEdit() {
    console.log("[scheduler/admin] Save inline worker", {
      worker_id: editingInlineWorkerId,
      name: inlineWorkerName,
      worker_type: inlineWorkerType,
      phone: inlineWorkerPhone,
      preferred_locations: inlineWorkerZones
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    });

    onCancelInlineEdit();
  }

  function onDeleteSelectedWorker() {
    if (!selectedWorkerId) return;
    console.log("[scheduler/admin] Delete Worker clicked =", selectedWorkerId);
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
            <div className="text-sm font-semibold">Scheduler Workspace</div>
            <div className="text-xs text-slate-500 mt-1">
              Plan, review, and adjust weekly schedules for the selected tenant and date range.
            </div>
          </div>

          <button
            type="button"
            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900/30"
            onClick={() => setView("admin")}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">Back to Admin</span>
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
          <div className="text-sm font-semibold">Scheduler Admin</div>
          <div className="text-xs text-slate-500 mt-1">
            Review master data and generate schedule for the selected tenant and date range.
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          <button
            type="button"
            onClick={onToggleResults}
            disabled={resultsLoading}
            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/30"
          >
            <ArrowLeftRight className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">
              {resultsLoading
                ? "Loading..."
                : rightPanelMode === "results"
                  ? "View Master Data"
                  : "View Schedules Table"}
            </span>
          </button>
        </div>


      </div>

      <div className="flex-1 min-h-0 p-4">
        <div className="grid h-full grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)] gap-4 xl:items-stretch">
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-visible">
              <div className="py-3 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="text-sm font-semibold">Schedule Config</div>
              </div>

              <div className="p-4 space-y-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-2">Tenant</label>

                    {tenantLocked ? (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm font-medium">
                            {getTenantLabel(tenantId)}
                          </div>
                          <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
                            Locked
                          </span>
                        </div>
                        {/* <div className="mt-1 text-[11px] text-slate-500">
                          Tenant is bound from current URL context and cannot be changed here.
                        </div> */}
                      </div>
                    ) : (
                      <select
                        value={tenantId}
                        onChange={(e) => {
                          const nextTenantId = e.target.value;
                          setTenantId(nextTenantId);
                          setRightPanelMode("results");
                          setMasterDetailView("workers");
                          setResultsRows([]);
                        }}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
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
                      Date Range
                    </label>

                    <SchedulerDateRangePicker
                      startDate={scheduleStartDate}
                      endDate={scheduleEndDate}
                      onChange={handleSharedDateRangeChange}
                    />

                    <div className="mt-2 text-[11px] text-slate-500">
                      Default range uses the current week (Mon-Sun).
                    </div>

                    <button
                      type="button"
                      onClick={onGenerateSchedule}
                      disabled={runLoading}
                      className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" />
                      {runLoading ? "Generating..." : "Generate Schedule"}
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
                <div className="text-sm font-semibold">Schedule Status</div>
              </div>

              <div className="p-4 space-y-3">
                <div className={scheduleStatusRowClass("neutral")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">Assigned</span>
                  <span className={scheduleStatusCountClass("neutral")}>{weekSummary.assigned}</span>
                </div>

                <div className={scheduleStatusRowClass("pending")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">Pending</span>
                  <span className={scheduleStatusCountClass("pending")}>{weekSummary.pending}</span>
                </div>

                <div className={scheduleStatusRowClass("confirmed")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">Confirmed</span>
                  <span className={scheduleStatusCountClass("confirmed")}>{weekSummary.confirmed}</span>
                </div>

                <div className={scheduleStatusRowClass("declined")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">Declined</span>
                  <span className={scheduleStatusCountClass("declined")}>{weekSummary.declined}</span>
                </div>

                <div className={scheduleStatusRowClass("open")}>
                  <span className="font-medium text-slate-700 dark:text-slate-200">Open Shifts</span>
                  <span className={scheduleStatusCountClass("open")}>{weekSummary.openShifts}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden">
              <div className="px-3 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-sm font-semibold">Master Data</div>
                {/* <div className="text-[10px] text-slate-400 whitespace-nowrap">
                  Select a card to view details
                </div> */}
              </div>

              <div className="p-4 space-y-2 text-sm">
                <button
                  type="button"
                  onClick={() => openMasterDetail("workers")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white px-4 py-2.5 text-left hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900/30"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">Workers</span>
                  <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                    {masterLoading ? "..." : masterWorkers.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openMasterDetail("outlets")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white px-4 py-2.5 text-left hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900/30"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">Outlets</span>
                  <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                    {masterLoading ? "..." : masterRestaurants.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openMasterDetail("requirements")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white px-4 py-2.5 text-left hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900/30"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">Requirements</span>
                  <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                    {masterLoading ? "..." : masterShiftRequirements.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openMasterDetail("availability")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white px-4 py-2.5 text-left hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900/30"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">Availability</span>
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
                  ? `Master Data · ${currentMasterTable.title}`
                  : "Schedules Table"}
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
                        onChange={(e) => {
                          setResultsSearch(e.target.value);
                          setCurrentPage(1);
                          setMasterCurrentPage(1);
                        }}
                        placeholder={
                          rightPanelMode === "master"
                            ? "Search master data"
                            : "Search workers / outlet"
                        }
                        className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 pl-10 pr-3 text-sm text-slate-700 dark:text-slate-200 outline-none"
                      />
                    </div>

                    {rightPanelMode === "results" ? (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-500">Status:</span>
                          <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="h-11 min-w-[150px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-700 dark:text-slate-200 outline-none"
                          >
                            <option value="all">All</option>
                            <option value="assigned">Assigned</option>
                            <option value="open">Open</option>
                          </select>
                        </div>

                        <select
                          value={responseFilter}
                          onChange={(e) => setResponseFilter(e.target.value)}
                          className="h-11 min-w-[170px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-700 dark:text-slate-200 outline-none"
                        >
                          <option value="all">All Response</option>
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="declined">Declined</option>
                        </select>
                      </>
                    ) : null}
                  </div>

                  {rightPanelMode === "master" && masterDetailView === "workers" ? (
                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={onAddWorker}
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700"
                      >
                        <Plus className="h-4 w-4" />
                        Add Worker
                      </button>

                      <button
                        type="button"
                        onClick={onEditSelectedWorker}
                        disabled={!selectedWorkerId || !!editingInlineWorkerId}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Pencil className="h-4 w-4" />
                        Edit Selected
                      </button>

                      <button
                        type="button"
                        onClick={onDeleteSelectedWorker}
                        disabled={!selectedWorkerId || !!editingInlineWorkerId}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-200 bg-white px-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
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
                            onClick={() => {
                              setMasterDetailView(tab.key);
                              setMasterCurrentPage(1);
                            }}
                            className={[
                              "relative inline-flex items-center gap-2 pb-1 text-sm whitespace-nowrap transition-colors",
                              isActive
                                ? "font-semibold text-slate-900 dark:text-slate-100"
                                : "font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200",
                            ].join(" ")}
                          >
                            <span>{tab.label}</span>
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
                      Showing {currentMasterTable.countLabel}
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
                      Showing {filteredResultsRows.length} schedules
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="p-4 flex-1 min-h-0">
              {rightPanelMode === "master" ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/40 overflow-hidden h-full flex flex-col min-h-0">
                  <div className="flex-1 min-h-0 overflow-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead className="bg-slate-50 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                        <tr className="border-b border-slate-200 dark:border-slate-800">
                          {currentMasterTable.columns.map((column) => (
                            <th
                              key={column.key}
                              className="px-4 py-3 text-left"
                              style={{ width: column.width }}
                            >
                              {column.label}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {masterPaginatedRows.length > 0 ? (
                          masterPaginatedRows.map((row, index) => {
                            const rowWorkerId = String(row.worker_id ?? "");
                            const isSelectableWorkersTable = masterDetailView === "workers";
                            const isSelected =
                              isSelectableWorkersTable &&
                              selectedWorkerId &&
                              selectedWorkerId === rowWorkerId;
                            const isEditingInline =
                              masterDetailView === "workers" &&
                              editingInlineWorkerId === rowWorkerId;

                            return (
                              <tr
                                key={`${masterDetailView}-${index}`}
                                onClick={
                                  isSelectableWorkersTable
                                    ? () => {
                                      if (editingInlineWorkerId && editingInlineWorkerId !== rowWorkerId) return;
                                      setSelectedWorkerId(rowWorkerId);
                                    }
                                    : undefined
                                }
                                className={[
                                  "border-b border-slate-200 dark:border-slate-800",
                                  isSelectableWorkersTable ? "transition-colors" : "",
                                  editingInlineWorkerId && editingInlineWorkerId !== rowWorkerId
                                    ? "cursor-not-allowed"
                                    : isSelectableWorkersTable
                                      ? "cursor-pointer"
                                      : "",
                                  isEditingInline
                                    ? "bg-blue-50/80 ring-1 ring-inset ring-blue-200"
                                    : isSelectableWorkersTable && isSelected
                                      ? "bg-blue-50/80"
                                      : isSelectableWorkersTable && !editingInlineWorkerId
                                        ? "hover:bg-slate-50"
                                        : "",
                                ].join(" ")}
                              >
                                {currentMasterTable.columns.map((column) => {
                                  const isEditingInline =
                                    masterDetailView === "workers" &&
                                    editingInlineWorkerId === rowWorkerId;

                                  if (column.key === "__actions__" && masterDetailView === "workers") {
                                    const disabled = !isEditingInline;

                                    return (
                                      <td
                                        key={column.key}
                                        className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200"
                                      >
                                        <div className="inline-flex items-center gap-2">
                                          <button
                                            type="button"
                                            disabled={disabled}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (!disabled) onSaveInlineEdit();
                                            }}
                                            className={[
                                              "inline-flex h-8 items-center gap-1.5 rounded-lg border bg-white px-3 text-sm font-medium transition-colors",
                                              disabled
                                                ? "border-slate-200 text-slate-300 cursor-not-allowed"
                                                : "border-slate-200 text-blue-600 hover:bg-slate-50",
                                            ].join(" ")}
                                          >
                                            <Check className="h-4 w-4 shrink-0" />
                                            <span className="leading-none">Save</span>
                                          </button>

                                          <button
                                            type="button"
                                            disabled={disabled}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (!disabled) onCancelInlineEdit();
                                            }}
                                            className={[
                                              "inline-flex h-8 items-center gap-1.5 rounded-lg border bg-white px-3 text-sm font-medium transition-colors",
                                              disabled
                                                ? "border-slate-200 text-slate-300 cursor-not-allowed"
                                                : "border-slate-200 text-slate-700 hover:bg-slate-50",
                                            ].join(" ")}
                                          >
                                            <X className="h-4 w-4 shrink-0" />
                                            <span className="leading-none">Cancel</span>
                                          </button>
                                        </div>
                                      </td>
                                    );
                                  }

                                  if (isEditingInline && column.key === "name") {
                                    return (
                                      <td key={column.key} className="px-4 py-2 align-middle">
                                        <input
                                          value={inlineWorkerName}
                                          onChange={(e) => setInlineWorkerName(e.target.value)}
                                          onClick={(e) => e.stopPropagation()}
                                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none"
                                        />
                                      </td>
                                    );
                                  }

                                  if (isEditingInline && column.key === "worker_type") {
                                    return (
                                      <td key={column.key} className="px-4 py-2 align-middle">
                                        <select
                                          value={inlineWorkerType}
                                          onChange={(e) => setInlineWorkerType(e.target.value)}
                                          onClick={(e) => e.stopPropagation()}
                                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none"
                                        >
                                          <option value="FT">Full Time</option>
                                          <option value="PT">Part Time</option>
                                        </select>
                                      </td>
                                    );
                                  }

                                  if (isEditingInline && column.key === "preferred_locations") {
                                    return (
                                      <td key={column.key} className="px-4 py-2 align-middle">
                                        <input
                                          value={inlineWorkerZones}
                                          onChange={(e) => setInlineWorkerZones(e.target.value)}
                                          onClick={(e) => e.stopPropagation()}
                                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none"
                                        />
                                      </td>
                                    );
                                  }

                                  if (isEditingInline && column.key === "phone") {
                                    return (
                                      <td key={column.key} className="px-4 py-2 align-middle">
                                        <input
                                          value={inlineWorkerPhone}
                                          onChange={(e) => setInlineWorkerPhone(e.target.value)}
                                          onClick={(e) => e.stopPropagation()}
                                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none"
                                        />
                                      </td>
                                    );
                                  }

                                  return (
                                    <td
                                      key={column.key}
                                      className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200"
                                    >
                                      {column.key === "worker_type"
                                        ? workerTypeBadge(String(row[column.key]))
                                        : String(row[column.key] ?? "—")}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td
                              colSpan={currentMasterTable.columns.length}
                              className="px-4 py-6 text-slate-500"
                            >
                              No master data matches the current search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-4 py-3">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span>
                        Showing {masterPageStartItem}–{masterPageEndItem} of {currentMasterTable.rows.length}
                      </span>

                      <select
                        value={masterPageSize}
                        onChange={(e) => setMasterPageSize(Number(e.target.value))}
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
                        disabled={masterCurrentPage === 1}
                        onClick={() => setMasterCurrentPage((prev) => Math.max(1, prev - 1))}
                        className="inline-flex h-8 items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        ← Previous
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
                            onClick={() => setMasterCurrentPage(item)}
                            className={
                              item === masterCurrentPage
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
                        disabled={masterCurrentPage === masterTotalPages}
                        onClick={() =>
                          setMasterCurrentPage((prev) => Math.min(masterTotalPages, prev + 1))
                        }
                        className="inline-flex h-8 items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/40 overflow-hidden h-full flex flex-col min-h-0">
                  <div className="flex-1 min-h-0 overflow-auto">
                    <table className="w-full table-fixed text-sm border-collapse">
                      <thead className="bg-slate-50 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                        <tr className="border-b border-slate-200 dark:border-slate-800">
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">Restaurant</th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">Date</th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">Shift</th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">Worker</th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">Response</th>
                          <th className="px-4 py-3.5 text-left whitespace-nowrap">Actions</th>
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
                                  {row.restaurant_name || "—"}
                                </div>
                                <div className="mt-0.5 text-sm text-slate-500">{row.restaurant_id || "—"}</div>
                              </td>

                              <td className="px-4 py-3.5 text-slate-700 dark:text-slate-200">
                                {row.date || "—"}
                              </td>

                              <td className="px-4 py-3.5 text-slate-700 dark:text-slate-200">
                                {row.shift || "—"}
                              </td>

                              <td className="px-4 py-2">
                                <div className="font-semibold text-slate-900 dark:text-slate-100">
                                  {row.worker_name || "—"}
                                </div>
                                <div className="text-sm text-slate-500">{row.worker_phone || "—"}</div>
                              </td>

                              <td className="px-4 py-2 align-middle">
                                <span className={responseBadge(row.worker_response || "pending")}>
                                  {toTitleCase(row.worker_response || "pending")}
                                </span>
                              </td>

                              <td className="px-4 py-2 align-middle">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-slate-50"
                                  >
                                    <RefreshCw className="h-4 w-4" />
                                    Resend
                                  </button>

                                  <button
                                    type="button"
                                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                  >
                                    <Pencil className="h-4 w-4" />
                                    Change
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td className="px-4 py-6 text-slate-500" colSpan={6}>
                              No assignments match the current filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-4 py-3">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span>
                        Showing {pageStartItem}–{pageEndItem} of {filteredResultsRows.length}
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
                        ← Previous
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
                        Next →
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