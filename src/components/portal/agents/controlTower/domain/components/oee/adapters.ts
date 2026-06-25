import type {
  AvailabilityWorkCenterRow,
  MoPerformanceRiskRow,
  PerformanceWorkCenterRow,
  QualityWorkCenterRow,
} from "@/lib/controlTower/types";
import { formatInt, formatNumber, formatPercent } from "@/lib/utils/number";
import type { OeeMetricWorkCenterRow } from "./types";
import type { PerformanceTraceRow } from "@/lib/controlTower/types";

function ngTone(value: number): "default" | "warning" | "bad" {
  if (value >= 1) return "bad";
  if (value >= 0.05) return "warning";
  return "default";
}

function performanceTone(
  value: number | undefined,
): "default" | "good" | "warning" | "bad" {
  if (value === undefined) return "default";
  if (value >= 85) return "good";
  if (value >= 60) return "warning";
  return "bad";
}

export function qualityWorkCentersToOeeRows(
  rows: QualityWorkCenterRow[],
  t: (key: string) => string,
): OeeMetricWorkCenterRow[] {
  return rows.map((row) => ({
    id: `${row.plant}_${row.work_center_code}`,
    plantId: row.plant,
    workCenterCode: row.work_center_code,
    workCenterName: row.work_center_name,
    latestActivityTime: row.latest_report_time,
    source: {
      plantId: row.plant,
      workCenterCode: row.work_center_code,
    },
    metrics: [
      {
        label: t("controlTower.totalQty"),
        value: formatNumber(row.total_output_qty),
      },
      {
        label: t("controlTower.qualityPct"),
        value: formatPercent(row.quality_rate_pct),
        tone: "good",
      },
      {
        label: t("controlTower.ngPct"),
        value: formatPercent(row.ng_rate_pct),
        tone: ngTone(row.ng_rate_pct),
      },
      {
        label: t("controlTower.actions.ngQty"),
        value: formatNumber(row.ng_qty),
        tone: row.ng_qty > 0 ? "bad" : "default",
      },
    ],
    children: row.products.map((product, index) => {
      const productCode =
        product.mitemCode || product.moCode || `product-${index}`;

      return {
        id: `${row.plant}_${row.work_center_code}_${productCode}_${index}`,
        label: product.mitemCode || product.moCode || "-",
        sublabel: product.mitemName,
        meta: `${formatInt(product.poCount)} ${t(
          "controlTower.productionOrdersShort",
        )} • ${formatInt(product.outputQty)} ${t("controlTower.piecesShort")}`,
        source: {
          plantId: row.plant,
          workCenterCode: row.work_center_code,
          mitemCode: product.mitemCode,
          moCode: product.moCode,
        },
        metrics: [
          {
            label: t("controlTower.totalQty"),
            value: formatNumber(product.outputQty),
          },
          {
            label: t("controlTower.qualityPct"),
            value: formatPercent(product.qualityRatePct),
            tone: "good",
          },
          {
            label: t("controlTower.ngPct"),
            value: formatPercent(product.ngRatePct),
            tone: ngTone(product.ngRatePct),
          },
          {
            label: t("controlTower.actions.ngQty"),
            value: formatNumber(product.ngQty),
            tone: product.ngQty > 0 ? "bad" : "default",
          },
        ],
      };
    }),
  }));
}

export function performanceWorkCentersToOeeRows(
  rows: PerformanceWorkCenterRow[],
  t: (key: string) => string,
): OeeMetricWorkCenterRow[] {
  return rows.map((row) => ({
    id: `${row.plant}_${row.workCenterCode}`,
    plantId: row.plant,
    workCenterCode: row.workCenterCode,
    workCenterName: row.workCenterName,
    latestActivityTime: row.latestActivityTime,
    source: {
      plantId: row.plant,
      workCenterCode: row.workCenterCode,
    },
    metrics: [
      {
        label: t("controlTower.performance.performance"),
        value: formatPercent(row.performancePct),
        tone: performanceTone(row.performancePct),
      },
      {
        label: t("controlTower.performance.runTime"),
        value: formatNumber(row.runtimeHours),
      },
      {
        label: t("controlTower.performance.idealProductionTime"),
        value: formatNumber(row.idealProductionTimeHours ?? 0),
      },
      {
        label: t("controlTower.table.output"),
        value: formatNumber(row.actualOutputQty),
      },
    ],
    children: [
      {
        id: `${row.plant}_${row.workCenterCode}_summary`,
        label: t("controlTower.performance.workCenterSummary"),
        sublabel: row.mappingStatus,
        meta: `${t("controlTower.performance.reviewRequired")}: ${formatPercent(
          row.reviewRequiredPct,
        )}`,
        source: {
          plantId: row.plant,
          workCenterCode: row.workCenterCode,
        },
        metrics: [
          {
            label: t("controlTower.performance.readyRows"),
            value: `${formatNumber(row.readyRows)} / ${formatNumber(
              row.rowCount,
            )}`,
            tone: row.readyRows > 0 ? "good" : "warning",
          },
          {
            label: t("controlTower.performance.workstations"),
            value: formatNumber(row.workstationCount ?? 0),
          },
          {
            label: t("controlTower.performance.processes"),
            value: formatNumber(row.processCount ?? 0),
          },
          {
            label: t("controlTower.performance.mappingStatus"),
            value: row.mappingStatus,
            tone:
              row.mappingStatus === "READY" ||
              row.mappingStatus === "READY_FOR_OEE_PERFORMANCE"
                ? "good"
                : "warning",
          },
        ],
      },
    ],
  }));
}

export function availabilityWorkCentersToOeeRows(
  rows: AvailabilityWorkCenterRow[],
  t: (key: string) => string,
): OeeMetricWorkCenterRow[] {
  return rows.map((row) => ({
    id: `${row.plant}_${row.workCenterCode}`,
    plantId: row.plant,
    workCenterCode: row.workCenterCode,
    workCenterName: row.workCenterName,
    latestActivityTime: row.latestActivityTime,

    metrics: [
      {
        label: t("controlTower.availability.productionUtilizationPct"),
        value: `${row.productionUtilizationPct.toFixed(1)}%`,
        tone:
          row.reviewRequiredCount > 0
            ? "warning"
            : row.productionUtilizationPct >= 80
              ? "good"
              : "default",
      },
      {
        label: t("controlTower.availability.runtimeHours"),
        value: row.runtimeHours.toFixed(1),
      },
      {
        label: t("controlTower.availability.plannedProductionHour"),
        value: row.plannedProductionHour.toFixed(1),
      },
      {
        label: t("controlTower.availability.reviewRequiredCount"),
        value: row.reviewRequiredCount.toLocaleString(),
        tone: row.reviewRequiredCount > 0 ? "warning" : "good",
      },
    ],

    children: [],

    source: {
      source: row.source ?? "",
      sourceType: row.sourceType ?? "",
      jobId: row.jobId ?? "",
    },
  }));
}

export function performanceRiskRowsToOeeRows(
  rows: MoPerformanceRiskRow[],
  t: (key: string) => string,
): OeeMetricWorkCenterRow[] {
  const grouped = new Map<string, OeeMetricWorkCenterRow>();

  for (const row of rows) {
    const workCenterCode = row.workCenterCode || t("controlTower.unknown");
    const groupId = `${row.plant}_${workCenterCode}`;

    const child = {
      id: `${groupId}_${row.moCode}_${row.mitemCode ?? ""}`,
      label: row.moCode,
      sublabel: row.mitemCode
        ? `${row.mitemCode}${row.mitemName ? ` · ${row.mitemName}` : ""}`
        : row.mitemName,
      meta: `${t("controlTower.performance.mappingStatus")}: ${
        row.mappingStatus
      }`,
      metrics: [
        {
          label: t("controlTower.performance.performance"),
          value:
            row.performancePct === undefined
              ? "-"
              : formatPercent(row.performancePct),
          tone: performanceTone(row.performancePct),
        },
        {
          label: t("controlTower.performance.runTime"),
          value: formatNumber(row.runtimeHours),
        },
        {
          label: t("controlTower.performance.idealProductionTime"),
          value: formatNumber(row.idealProductionTimeHours ?? 0),
        },
        {
          label: t("controlTower.table.output"),
          value: formatNumber(row.actualOutputQty),
        },
      ],
      source: {
        plantId: row.plant,
        workCenterCode,
        moCode: row.moCode,
        mitemCode: row.mitemCode ?? "",
      },
    };

    const current = grouped.get(groupId);

    if (!current) {
      grouped.set(groupId, {
        id: groupId,
        plantId: row.plant,
        workCenterCode,
        workCenterName: row.workCenterName,
        latestActivityTime: undefined,
        metrics: [
          {
            label: t("controlTower.performance.performance"),
            value:
              row.performancePct === undefined
                ? "-"
                : formatPercent(row.performancePct),
            tone: performanceTone(row.performancePct),
          },
          {
            label: t("controlTower.performance.runTime"),
            value: formatNumber(row.runtimeHours),
          },
          {
            label: t("controlTower.performance.idealProductionTime"),
            value: formatNumber(row.idealProductionTimeHours ?? 0),
          },
          {
            label: t("controlTower.table.output"),
            value: formatNumber(row.actualOutputQty),
          },
        ],
        children: [child],
        source: {
          plantId: row.plant,
          workCenterCode,
        },
      });

      continue;
    }

    current.children.push(child);
  }

  return Array.from(grouped.values());
}

export function performanceTraceToOeeRows(
  rows: PerformanceTraceRow[],
  t: (key: string) => string,
): OeeMetricWorkCenterRow[] {
  const grouped = new Map<string, OeeMetricWorkCenterRow>();

  rows.forEach((row, index) => {
    const key = `${row.plant}_${row.moCode}_${row.mesWorkcenterCode ?? "na"}`;

    const existing = grouped.get(key);

    const child = {
      id: `${key}_${row.mesWorkstationCode ?? "na"}_${index}`,
      label: row.mesWorkstationCode ?? "-",
      sublabel: row.mesWorkstationName ?? "-",
      meta: `${t("controlTower.performance.mappingStatus")}: ${
        row.mappingStatus ?? "-"
      }`,
      metrics: [
        {
          label: t("controlTower.performance.actualOutput"),
          value: String(row.actualOutputQty ?? 0),
        },
        {
          label: t("controlTower.performance.expectedOutput"),
          value: String(row.expectedOutputQty ?? 0),
        },
        {
          label: t("controlTower.performance.runtimeHours"),
          value: String(row.runtimeHours ?? 0),
        },
      ],
    };

    if (!existing) {
      grouped.set(key, {
        id: key,
        plantId: row.plant,
        workCenterCode: row.mesWorkcenterCode ?? "-",
        workCenterName: row.mesWorkcenterName,
        latestActivityTime: undefined,
        metrics: [
          {
            label: t("controlTower.performance.actualOutput"),
            value: String(row.actualOutputQty ?? 0),
          },
          {
            label: t("controlTower.performance.runtimeHours"),
            value: String(row.runtimeHours ?? 0),
          },
        ],
        children: [child],
      });

      return;
    }

    existing.children.push(child);
  });

  return Array.from(grouped.values());
}
