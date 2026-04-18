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
const [startDate, setStartDate] = useState("2026-04-13");
const [endDate, setEndDate] = useState("2026-04-19");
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