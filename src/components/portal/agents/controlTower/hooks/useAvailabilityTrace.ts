"use client";

import { useCallback, useState } from "react";
import type {
  AvailabilityTraceResponse,
  ControlTowerDomain,
} from "@/lib/controlTower/types";

type Params = {
  tenantId: string;
  domain?: ControlTowerDomain;
};

type LoadAvailabilityTraceParams = {
  moCode?: string;
  plantId?: string;
  workCenterCode?: string;
  dateFrom?: string;
  dateTo?: string;
};

type Result = {
  trace: AvailabilityTraceResponse | null;
  loading: boolean;
  error: string | null;
  loadTrace: (params: LoadAvailabilityTraceParams) => Promise<void>;
  clear: () => void;
};

function isAvailabilityTraceResponse(
  data: unknown,
): data is AvailabilityTraceResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as AvailabilityTraceResponse).action === "availability_trace"
  );
}

export function useAvailabilityTrace({
  tenantId,
  domain = "availability",
}: Params): Result {
  const [trace, setTrace] = useState<AvailabilityTraceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTrace = useCallback(
    async (params: LoadAvailabilityTraceParams) => {
      try {
        setLoading(true);
        setError(null);

        if (!params.workCenterCode && !params.moCode) {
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
            action: "availability_trace",
            filters: {
              plantId: params.plantId,
              workCenterCode: params.workCenterCode,
              dateFrom: params.dateFrom,
              dateTo: params.dateTo,
              moCode: params.moCode,
              limit: 500,
            },
          }),
        });

        const json: {
          ok: boolean;
          data?: unknown;
          error?: string;
        } = await response.json();

        if (!json.ok || !isAvailabilityTraceResponse(json.data)) {
          throw new Error(json.error || "availability_trace_failed");
        }

        setTrace(json.data);
      } catch (err) {
        setTrace(null);
        setError(
          err instanceof Error ? err.message : "availability_trace_error",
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
