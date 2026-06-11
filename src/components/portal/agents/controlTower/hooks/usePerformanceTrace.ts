"use client";

import { useCallback, useState } from "react";
import type {
  ControlTowerDomain,
  PerformanceTraceResponse,
} from "@/lib/controlTower/types";

type Params = {
  tenantId: string;
  domain?: ControlTowerDomain;
};

type LoadPerformanceTraceParams = {
  moCode?: string;
  plantId?: string;
  workCenterCode?: string;
  dateFrom?: string;
  dateTo?: string;
};

type Result = {
  trace: PerformanceTraceResponse | null;
  loading: boolean;
  error: string | null;
  loadTrace: (params: LoadPerformanceTraceParams) => Promise<void>;
  clear: () => void;
};

function isPerformanceTraceResponse(
  data: unknown,
): data is PerformanceTraceResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as PerformanceTraceResponse).action === "performance_trace"
  );
}

export function usePerformanceTrace({
  tenantId,
  domain = "mes",
}: Params): Result {
  const [trace, setTrace] = useState<PerformanceTraceResponse | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const loadTrace = useCallback(
    async (params: LoadPerformanceTraceParams) => {
      try {
        setLoading(true);
        setError(null);

        if (!params.moCode && !params.workCenterCode) {
          setTrace(null);
          return;
        }
        const response = await fetch("/api/control-tower/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tenantId,
            domain,
            action: "performance_trace",
            filters: {
              moCode: params.moCode,
              plantId: params.plantId,
              workCenterCode: params.workCenterCode,
              dateFrom: params.dateFrom,
              dateTo: params.dateTo,
              limit: 50,
            },
          }),
        });

        const json: {
          ok: boolean;
          data?: unknown;
          error?: string;
        } = await response.json();

        if (!json.ok || !isPerformanceTraceResponse(json.data)) {
          throw new Error(json.error || "performance_trace_failed");
        }

        setTrace(json.data);
      } catch (err) {
        setTrace(null);

        setError(
          err instanceof Error ? err.message : "performance_trace_error",
        );
      } finally {
        setLoading(false);
      }
    },
    [tenantId, domain],
  );

  const clear = useCallback(() => {
    setTrace(null);
    setError(null);
  }, []);

  return {
    trace,
    loading,
    error,
    loadTrace,
    clear,
  };
}
