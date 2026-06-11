import type { MesWorkCenterRow } from "@/lib/controlTower/types";
import { formatInt, formatNumber, formatPercent } from "@/lib/utils/number";
import type { OeeMetricWorkCenterRow } from "./types";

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
      )} • ${formatInt(product.outputQty)} pcs`,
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
