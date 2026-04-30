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

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch("/api/control-tower/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenantId,
          domain,
          action: "overview",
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
    fetchOverview();
  }, [fetchOverview]);

  return {
    data,
    loading,
    error,
    lastRefreshed,
    refresh: fetchOverview,
  };
}