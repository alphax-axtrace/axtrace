"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  ControlTowerDomain,
  MoPerformanceRiskResponse,
  PerformanceOverviewResponse,
} from "@/lib/controlTower/types";
import type { PlantFilter } from "../domain/components/PlantFilterTabs";

type UsePerformanceValidationDataParams = {
  tenantId: string;
  domain?: ControlTowerDomain;
  plantFilter: PlantFilter;
};

type UsePerformanceValidationDataResult = {
  overview: PerformanceOverviewResponse | null;
  risk: MoPerformanceRiskResponse | null;
  loading: boolean;
  error: string | null;
  lastRefreshed: string | null;
  refresh: () => Promise<void>;
};

function isPerformanceOverviewResponse(
  data: unknown
): data is PerformanceOverviewResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as PerformanceOverviewResponse).action === "performance_overview"
  );
}

function isMoPerformanceRiskResponse(
  data: unknown
): data is MoPerformanceRiskResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as MoPerformanceRiskResponse).action === "mo_performance_risk"
  );
}

export function usePerformanceValidationData({
  tenantId,
  domain = "mes",
  plantFilter,
}: UsePerformanceValidationDataParams): UsePerformanceValidationDataResult {
  const [overview, setOverview] =
    useState<PerformanceOverviewResponse | null>(null);
  const [risk, setRisk] = useState<MoPerformanceRiskResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const baseFilters = {
        plantId: plantFilter,
      };

      const [overviewRes, riskRes] = await Promise.all([
        fetch("/api/control-tower/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tenantId,
            domain,
            action: "performance_overview",
            filters: {
              ...baseFilters,
              limit: 20,
            },
          }),
        }),
        fetch("/api/control-tower/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tenantId,
            domain,
            action: "mo_performance_risk",
            filters: {
              ...baseFilters,
              limit: 50,
            },
          }),
        }),
      ]);

      const overviewJson: {
        ok: boolean;
        data?: unknown;
        error?: string;
      } = await overviewRes.json();

      const riskJson: {
        ok: boolean;
        data?: unknown;
        error?: string;
      } = await riskRes.json();

      if (
        !overviewJson.ok ||
        !isPerformanceOverviewResponse(overviewJson.data)
      ) {
        throw new Error(overviewJson.error || "performance_overview_failed");
      }

      if (!riskJson.ok || !isMoPerformanceRiskResponse(riskJson.data)) {
        throw new Error(riskJson.error || "mo_performance_risk_failed");
      }

      setOverview(overviewJson.data);
      setRisk(riskJson.data);
      setLastRefreshed(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "performance_error");
      setOverview(null);
      setRisk(null);
    } finally {
      setLoading(false);
    }
  }, [tenantId, domain, plantFilter]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    overview,
    risk,
    loading,
    error,
    lastRefreshed,
    refresh,
  };
}