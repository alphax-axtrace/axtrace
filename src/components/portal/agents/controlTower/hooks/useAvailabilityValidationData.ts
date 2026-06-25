"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  AvailabilityOverviewResponse,
  AvailabilityValidationResponse,
  AvailabilityWorkCenterResponse,
  ControlTowerDomain,
} from "@/lib/controlTower/types";
import type { PlantFilter } from "../domain/components/PlantFilterTabs";

type UseAvailabilityValidationDataParams = {
  tenantId: string;
  domain?: ControlTowerDomain;
  plantFilter: PlantFilter;
};

type UseAvailabilityValidationDataResult = {
  overview: AvailabilityOverviewResponse | null;
  workCenters: AvailabilityWorkCenterResponse | null;
  validation: AvailabilityValidationResponse | null;
  loading: boolean;
  error: string | null;
  lastRefreshed: string | null;
  refresh: () => Promise<void>;
};

function isAvailabilityOverviewResponse(
  data: unknown,
): data is AvailabilityOverviewResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as AvailabilityOverviewResponse).action === "availability_overview"
  );
}

function isAvailabilityWorkCenterResponse(
  data: unknown,
): data is AvailabilityWorkCenterResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as AvailabilityWorkCenterResponse).action ===
      "availability_work_center"
  );
}

function isAvailabilityValidationResponse(
  data: unknown,
): data is AvailabilityValidationResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as AvailabilityValidationResponse).action ===
      "availability_validation"
  );
}

export function useAvailabilityValidationData({
  tenantId,
  domain = "availability",
  plantFilter,
}: UseAvailabilityValidationDataParams): UseAvailabilityValidationDataResult {
  const [overview, setOverview] = useState<AvailabilityOverviewResponse | null>(
    null,
  );

  const [workCenters, setWorkCenters] =
    useState<AvailabilityWorkCenterResponse | null>(null);

  const [validation, setValidation] =
    useState<AvailabilityValidationResponse | null>(null);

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

      const [overviewRes, workCenterRes, validationRes] = await Promise.all([
        fetch("/api/control-tower/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tenantId,
            domain,
            action: "availability_overview",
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
            action: "availability_work_center",
            filters: {
              ...baseFilters,
              limit: 100,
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
            action: "availability_validation",
            filters: {
              ...baseFilters,
              limit: 100,
            },
          }),
        }),
      ]);

      const overviewJson: {
        ok: boolean;
        data?: unknown;
        error?: string;
      } = await overviewRes.json();

      const workCenterJson: {
        ok: boolean;
        data?: unknown;
        error?: string;
      } = await workCenterRes.json();

      const validationJson: {
        ok: boolean;
        data?: unknown;
        error?: string;
      } = await validationRes.json();

      if (
        !overviewJson.ok ||
        !isAvailabilityOverviewResponse(overviewJson.data)
      ) {
        throw new Error(overviewJson.error || "availability_overview_failed");
      }

      if (
        !workCenterJson.ok ||
        !isAvailabilityWorkCenterResponse(workCenterJson.data)
      ) {
        throw new Error(
          workCenterJson.error || "availability_work_center_failed",
        );
      }

      if (
        !validationJson.ok ||
        !isAvailabilityValidationResponse(validationJson.data)
      ) {
        throw new Error(
          validationJson.error || "availability_validation_failed",
        );
      }

      setOverview(overviewJson.data);
      setWorkCenters(workCenterJson.data);
      setValidation(validationJson.data);
      setLastRefreshed(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "availability_error");
      setOverview(null);
      setWorkCenters(null);
      setValidation(null);
    } finally {
      setLoading(false);
    }
  }, [tenantId, domain, plantFilter]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    overview,
    workCenters,
    validation,
    loading,
    error,
    lastRefreshed,
    refresh,
  };
}
