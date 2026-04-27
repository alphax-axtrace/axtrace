import { useEffect, useState } from "react";
import {
  buildOverview,
  buildWorkerTraceDetail,
} from "@/lib/workforceInsight";
import { resolveWorkforceDataSource } from "@/lib/workforceInsight/repo/resolveWorkforceDataSource";
import { workforceWorkerRepo } from "@/lib/workforceInsight/repo/workforceWorkerRepo";
import type {
  WorkforceOverview,
  WorkerDetail,
  ShiftRecord,
} from "@/lib/workforceInsight/types";


// 👇 ADD HERE (RIGHT AFTER IMPORTS, BEFORE TYPES)

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getCurrentWeekRange(): { start: string; end: string } {
  const now = new Date();
  const day = now.getDay();

  const mondayOffset = day === 0 ? -6 : 1 - day;

  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return {
    start: toIsoDate(monday),
    end: toIsoDate(sunday),
  };
}


type UseWorkforceInsightDataResult = {
  loading: boolean;
  overview: WorkforceOverview | null;
  selectedWorker: WorkerDetail | null;
  startDate: string;
  endDate: string;
  setDateRange: (start: string, end: string) => void;
  employmentFilter: EmploymentFilter;
  setEmploymentFilter: (value: EmploymentFilter) => void;
  statusFilter: StatusFilter;
  setStatusFilter: (value: StatusFilter) => void;
  selectWorker: (workerId: string) => void;
  closeWorker: () => void;
};
type StatusFilter = "active" | "inactive" | "all";
type EmploymentFilter = "all" | "full-time" | "part-time";

function getTenantFromQuery(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const params = new URLSearchParams(window.location.search);
  return (params.get("tenant") ?? "").trim().toLowerCase();
}

export function useWorkforceInsightData(): UseWorkforceInsightDataResult {
  const [loading, setLoading] = useState(true);
  const [shifts, setShifts] = useState<ShiftRecord[]>([]);
  const [overview, setOverview] = useState<WorkforceOverview | null>(null);
  const [selectedWorker, setSelectedWorker] = useState<WorkerDetail | null>(null);
const initialWeek = getCurrentWeekRange();

const [startDate, setStartDate] = useState(initialWeek.start);
const [endDate, setEndDate] = useState(initialWeek.end);
  const [employmentFilter, setEmploymentFilter] =
    useState<EmploymentFilter>("all");
const [statusFilter, setStatusFilter] =
  useState<StatusFilter>("active");

  useEffect(() => {
    async function load() {
      setLoading(true);

      try {
        const tenantLabel = getTenantFromQuery();
        const repo = resolveWorkforceDataSource(tenantLabel);

        const [data, workerMetaMap] = await Promise.all([
repo.getShifts({
  tenantId: tenantLabel,
  scheduleDate: startDate,
}),
          workforceWorkerRepo.getEmploymentMap(tenantLabel),
        ]);

const filteredData = data.filter((shift) => {
  const workerMeta = workerMetaMap[shift.workerId];

  if (employmentFilter !== "all") {
    const workerEmploymentType = workerMeta?.employmentType;

    if (!workerEmploymentType || workerEmploymentType !== employmentFilter) {
      return false;
    }
  }

  if (statusFilter !== "all") {
    const workerStatus = workerMeta?.status;

    if (!workerStatus || workerStatus !== statusFilter) {
      return false;
    }
  }

  return true;
});

        setShifts(filteredData);
        setOverview(buildOverview(filteredData));
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [startDate, employmentFilter, statusFilter]);

  function selectWorker(workerId: string) {
    const detail = buildWorkerTraceDetail(workerId, shifts);
    setSelectedWorker(detail);
  }

  function closeWorker() {
    setSelectedWorker(null);
  }

return {
  loading,
  overview,
  selectedWorker,
  startDate,
  endDate,
  setDateRange: (start: string, end: string) => {
    setStartDate(start);
    setEndDate(end);
  },
  employmentFilter,
  setEmploymentFilter,
  statusFilter,
  setStatusFilter,
  selectWorker,
  closeWorker,
};
}