import type {
  MesWorkCenterRow,
  MoPerformanceRiskRow,
  PerformanceWorkCenterRow,
} from "@/lib/controlTower/types";
import { formatInt, formatNumber, formatPercent } from "@/lib/utils/number";
import type { OeeMetricWorkCenterRow } from "./types";
import type { PerformanceTraceRow } from "@/lib/controlTower/types";
function qualityRate(okQty: number, totalQty: number): number {
  return totalQty > 0 ? (okQty / totalQty) * 100 : 0;
}

function workCenterQualityPct(row: MesWorkCenterRow): number {
  const products = row.products ?? [];

  const totalOkQty = products.reduce((sum, product) => sum + product.okQty, 0);

  const totalQty = products.reduce(
    (sum, product) => sum + product.outputQty,
    0,
  );

  return totalQty > 0 ? (totalOkQty / totalQty) * 100 : 0;
}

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
  rows: MesWorkCenterRow[],
  t: (key: string) => string,
): OeeMetricWorkCenterRow[] {
  return rows.map((row) => ({
    id: `${row.plantId}_${row.workCenterCode}`,
    plantId: row.plantId,
    workCenterCode: row.workCenterCode,
    workCenterName: row.workCenterName,
    latestActivityTime: row.latestReportTime,
    source: {
      plantId: row.plantId,
      workCenterCode: row.workCenterCode,
    },
    metrics: [
      {
        label: t("controlTower.totalQty"),
        value: formatNumber(row.outputQty),
      },
      {
        label: t("controlTower.qualityPct"),
        value: formatPercent(workCenterQualityPct(row)),
        tone: "good",
      },
      {
        label: t("controlTower.ngPct"),
        value: formatPercent(row.ngRatePct),
        tone: ngTone(row.ngRatePct),
      },
      {
        label: t("controlTower.actions.ngQty"),
        value: formatNumber(row.ngQty),
        tone: row.ngQty > 0 ? "bad" : "default",
      },
    ],
    children: (row.products ?? []).map((product) => ({
      id: `${row.plantId}_${row.workCenterCode}_${product.mitemCode}`,
      label: product.mitemCode,
      sublabel: product.mitemName,
      meta: `${formatInt(product.poCount)} ${t(
        "controlTower.productionOrdersShort",
      )} • ${formatInt(product.outputQty)} ${t("controlTower.piecesShort")}`,
      source: {
        plantId: row.plantId,
        workCenterCode: row.workCenterCode,
        mitemCode: product.mitemCode,
      },
      metrics: [
        {
          label: t("controlTower.totalQty"),
          value: formatNumber(product.outputQty),
        },
        {
          label: t("controlTower.qualityPct"),
          value: formatPercent(qualityRate(product.okQty, product.outputQty)),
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
    })),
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
