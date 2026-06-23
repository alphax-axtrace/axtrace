import { useEffect, useState, useCallback } from "react";
import type {
  ControlTowerDomain,
  ControlTowerResponse,
} from "@/lib/controlTower/types";

type UseControlTowerDataParams = {
  tenantId: string;
  domain?: ControlTowerDomain;
};

type UseControlTowerDataResult = {
  data: ControlTowerResponse | null;
  loading: boolean;
  error: string | null;
  lastRefreshed: string | null;
  refresh: () => Promise<void>;
};

export function useControlTowerData({
  tenantId,
  domain = "mes",
}: UseControlTowerDataParams): UseControlTowerDataResult {
  const [data, setData] = useState<ControlTowerResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<string | null>(null);

  const fetchControlTowerData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const action =
        domain === "quality_work_center" ? "quality_work_center" : "overview";

      const res = await fetch("/api/control-tower/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenantId,
          domain,
          action,
          filters:
            domain === "quality_work_center"
              ? {
                  limit: 1000,
                }
              : undefined,
        }),
      });

      const json: {
        ok: boolean;
        data?: ControlTowerResponse;
        error?: string;
      } = await res.json();

      if (!json.ok || !json.data) {
        throw new Error(json.error || "fetch_failed");
      }

      setData(json.data);
      setLastRefreshed(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "unknown_error");
    } finally {
      setLoading(false);
    }
  }, [tenantId, domain]);

  useEffect(() => {
    fetchControlTowerData();
  }, [fetchControlTowerData]);

  return {
    data,
    loading,
    error,
    lastRefreshed,
    refresh: fetchControlTowerData,
  };
}
