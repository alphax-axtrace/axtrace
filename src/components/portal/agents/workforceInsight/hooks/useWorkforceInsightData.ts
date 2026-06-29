import { useEffect, useState } from "react";
import { buildOverview, buildWorkerTraceDetail } from "@/lib/workforceInsight";
import { resolveWorkforceDataSource } from "@/lib/workforceInsight/repo/resolveWorkforceDataSource";
import {
  workforceWorkerRepo,
  type WorkforceWorkerMetaMap,
} from "@/lib/workforceInsight/repo/workforceWorkerRepo";
import type {
  WorkforceOverview,
  WorkerDetail,
  ShiftRecord,
  WorkforceWorkerSort,
  WorkforceEmploymentFilter,
  WorkforceStatusFilter,
} from "@/lib/workforceInsight/types";
import { buildWorkerDisplayLabel } from "@/lib/workers/buildWorkerDisplayLabel";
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

export type WorkforceFilterOption = {
  id: string;
  label: string;
  searchText?: string;
};

type UseWorkforceInsightDataResult = {
  loading: boolean;
  overview: WorkforceOverview | null;
  selectedWorker: WorkerDetail | null;

  startDate: string;
  endDate: string;
  setDateRange: (start: string, end: string) => void;

  employmentFilter: WorkforceEmploymentFilter;
  setEmploymentFilter: (value: WorkforceEmploymentFilter) => void;

  statusFilter: WorkforceStatusFilter;
  setStatusFilter: (value: WorkforceStatusFilter) => void;

  workerIds: string[];
  setWorkerIds: (value: string[]) => void;

  outletIds: string[];
  setOutletIds: (value: string[]) => void;

  workerOptions: WorkforceFilterOption[];
  outletOptions: WorkforceFilterOption[];

  workerSort: WorkforceWorkerSort;
  setWorkerSort: (value: WorkforceWorkerSort) => void;

  selectWorker: (workerId: string) => void;
  closeWorker: () => void;
};

function getTenantFromQuery(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const params = new URLSearchParams(window.location.search);
  return (params.get("tenant") ?? "").trim().toLowerCase();
}

function buildWorkerOptions(
  shifts: ShiftRecord[],
  tenantId: string,
  workerMetaMap: WorkforceWorkerMetaMap,
): WorkforceFilterOption[] {
  const optionByWorkerId = new Map<string, WorkforceFilterOption>();

  for (const shift of shifts) {
    if (!shift.workerId || shift.workerId === "UNKNOWN") {
      continue;
    }

    if (optionByWorkerId.has(shift.workerId)) {
      continue;
    }

    const workerMeta = workerMetaMap[shift.workerId];

    const label =
      buildWorkerDisplayLabel(
        {
          name:
            workerMeta?.name ||
            shift.workerName ||
            shift.workerLabel ||
            shift.workerId,
          employer: workerMeta?.employer,
          employmentType: workerMeta?.employmentType,
          assignmentMode: workerMeta?.assignmentMode,
          permitType: workerMeta?.permitType,
          address: workerMeta?.address,
          school: workerMeta?.school,
          referral: workerMeta?.referral,
        },
        tenantId,
      ) ||
      workerMeta?.name ||
      shift.workerName ||
      shift.workerLabel ||
      shift.workerId;

    optionByWorkerId.set(shift.workerId, {
      id: shift.workerId,
      label,
      searchText: [shift.workerId, shift.workerName, shift.workerLabel]
        .filter(Boolean)
        .join(" "),
    });
  }

  return Array.from(optionByWorkerId.values()).sort((a, b) =>
    a.label.localeCompare(b.label),
  );
}

function buildOutletOptions(shifts: ShiftRecord[]): WorkforceFilterOption[] {
  const optionByOutletId = new Map<string, WorkforceFilterOption>();

  for (const shift of shifts) {
    if (!shift.outletId) {
      continue;
    }

    if (optionByOutletId.has(shift.outletId)) {
      continue;
    }

    optionByOutletId.set(shift.outletId, {
      id: shift.outletId,
      label: shift.outletName || shift.outletId,
      searchText: [shift.outletId, shift.outletName].filter(Boolean).join(" "),
    });
  }

  return Array.from(optionByOutletId.values()).sort((a, b) =>
    a.label.localeCompare(b.label),
  );
}

function sortWorkers(
  workers: WorkforceOverview["workers"],
  sortMode: WorkforceWorkerSort,
): WorkforceOverview["workers"] {
  const nextWorkers = [...workers];

  if (sortMode === "name_asc") {
    return nextWorkers.sort((a, b) =>
      (a.workerName || a.workerId).localeCompare(b.workerName || b.workerId),
    );
  }

  if (sortMode === "name_desc") {
    return nextWorkers.sort((a, b) =>
      (b.workerName || b.workerId).localeCompare(a.workerName || a.workerId),
    );
  }

  if (sortMode === "score_asc") {
    return nextWorkers.sort((a, b) => a.operationalScore - b.operationalScore);
  }

  return nextWorkers.sort((a, b) => b.operationalScore - a.operationalScore);
}

export function useWorkforceInsightData(): UseWorkforceInsightDataResult {
  const [loading, setLoading] = useState(true);
  const [rawShifts, setRawShifts] = useState<ShiftRecord[]>([]);
  const [shifts, setShifts] = useState<ShiftRecord[]>([]);
  const [workerMetaMap, setWorkerMetaMap] = useState<WorkforceWorkerMetaMap>(
    {},
  );
  const [workerOptions, setWorkerOptions] = useState<WorkforceFilterOption[]>(
    [],
  );
  const [outletOptions, setOutletOptions] = useState<WorkforceFilterOption[]>(
    [],
  );
  const [overview, setOverview] = useState<WorkforceOverview | null>(null);
  const [selectedWorker, setSelectedWorker] = useState<WorkerDetail | null>(
    null,
  );
  const initialWeek = getCurrentWeekRange();

  const [startDate, setStartDate] = useState(initialWeek.start);
  const [endDate, setEndDate] = useState(initialWeek.end);
  const [employmentFilter, setEmploymentFilter] =
    useState<WorkforceEmploymentFilter>("all");

  const [statusFilter, setStatusFilter] =
    useState<WorkforceStatusFilter>("active");

  const [workerIds, setWorkerIds] = useState<string[]>(["all"]);

  const [outletIds, setOutletIds] = useState<string[]>(["all"]);

  const [workerSort, setWorkerSort] =
    useState<WorkforceWorkerSort>("score_desc");

  useEffect(() => {
    async function load() {
      setLoading(true);

      try {
        const tenantLabel = getTenantFromQuery();
        const repo = resolveWorkforceDataSource(tenantLabel);

        const [data, nextWorkerMetaMap] = await Promise.all([
          repo.getShifts({
            tenantId: tenantLabel,
            scheduleDate: startDate,
            startDate,
            endDate,
          }),
          workforceWorkerRepo.getEmploymentMap(tenantLabel),
        ]);

        setRawShifts(data);
        setWorkerMetaMap(nextWorkerMetaMap);
        setWorkerOptions(
          buildWorkerOptions(data, tenantLabel, nextWorkerMetaMap),
        );
        setOutletOptions(buildOutletOptions(data));
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [startDate, endDate]);
  useEffect(() => {
    const selectedWorkerIds = workerIds.filter(
      (workerId) => workerId !== "all",
    );

    const selectedOutletIds = outletIds.filter(
      (outletId) => outletId !== "all",
    );

    const filteredData = rawShifts.filter((shift) => {
      const workerMeta = workerMetaMap[shift.workerId];

      if (
        selectedWorkerIds.length > 0 &&
        !selectedWorkerIds.includes(shift.workerId)
      ) {
        return false;
      }

      if (
        selectedOutletIds.length > 0 &&
        !selectedOutletIds.includes(shift.outletId)
      ) {
        return false;
      }

      if (employmentFilter !== "all") {
        const workerEmploymentType = workerMeta?.employmentType;

        if (
          !workerEmploymentType ||
          workerEmploymentType !== employmentFilter
        ) {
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

    const nextOverview = buildOverview(filteredData);

    setShifts(filteredData);
    setOverview({
      ...nextOverview,
      workers: sortWorkers(nextOverview.workers, workerSort),
    });
  }, [
    rawShifts,
    workerMetaMap,
    employmentFilter,
    statusFilter,
    workerIds,
    outletIds,
    workerSort,
  ]);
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

    workerIds,
    setWorkerIds,
    outletIds,
    setOutletIds,

    workerOptions,
    outletOptions,

    workerSort,
    setWorkerSort,

    selectWorker,
    closeWorker,
  };
}
