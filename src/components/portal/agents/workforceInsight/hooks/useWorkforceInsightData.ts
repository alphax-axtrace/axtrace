import { useEffect, useState } from "react";
import {
  buildOverview,
  buildWorkerTraceDetail,
} from "@/lib/workforceInsight";
import { resolveWorkforceDataSource } from "@/lib/workforceInsight/repo/resolveWorkforceDataSource";
import type {
  WorkforceOverview,
  WorkerDetail,
  ShiftRecord,
} from "@/lib/workforceInsight/types";

type UseWorkforceInsightDataResult = {
  loading: boolean;
  overview: WorkforceOverview | null;
  selectedWorker: WorkerDetail | null;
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

export function useWorkforceInsightData(): UseWorkforceInsightDataResult {
  const [loading, setLoading] = useState(true);
  const [shifts, setShifts] = useState<ShiftRecord[]>([]);
  const [overview, setOverview] = useState<WorkforceOverview | null>(null);
  const [selectedWorker, setSelectedWorker] = useState<WorkerDetail | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);

      const tenantLabel = getTenantFromQuery();
      const repo = resolveWorkforceDataSource(tenantLabel);

      const data = await repo.getShifts(tenantLabel);

      setShifts(data);
      setOverview(buildOverview(data));
      setLoading(false);
    }

    load();
  }, []);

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
    selectWorker,
    closeWorker,
  };
}