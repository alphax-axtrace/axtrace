import type {
  MesActionItem,
  MesFreshness,
  MesKpis,
  MesOverviewResponse,
  MesReportLevelRow,
  MesRiskLevel,
  MesWorkCenterRow,
  MesWorkCenterSourceRow,
} from "../../types";

function toNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function riskTag(row: MesWorkCenterSourceRow): MesRiskLevel {
  if (toNumber(row.ngRatePct) >= 5 && toNumber(row.outputQty) >= 100) return "high";
  if (toNumber(row.ngRatePct) >= 3) return "medium";
  return "low";
}

function buildFreshness(reportRows: MesReportLevelRow[]): MesFreshness {
  const dates = reportRows
    .map((row) => row.reportDate)
    .filter(Boolean)
    .sort();

  const latest = dates.at(-1) ?? "";

  return {
    latestReportTime: latest,
reportCount: new Set(
  reportRows.map((row) => row.reportId).filter(Boolean)
).size,
  };
}

function buildKpis(reportRows: MesReportLevelRow[]): MesKpis {
  const plants = new Set(reportRows.map((row) => row.plantId).filter(Boolean));

  const uniqueReports = new Set(
    reportRows.map((row) => row.reportId).filter(Boolean)
  );

  const okQty = reportRows.reduce((sum, row) => sum + toNumber(row.okQty), 0);
  const ngQty = reportRows.reduce((sum, row) => sum + toNumber(row.ngQty), 0);
  const outputQty = okQty + ngQty;

  const latestReportTime =
    reportRows
      .map((row) => row.reportDate)
      .filter(Boolean)
      .sort()
      .at(-1) ?? "";

  return {
    activePlants: plants.size,
    reportCount: uniqueReports.size,
    outputQty,
    okQty,
    ngQty,
    qualityRatePct:
      outputQty > 0 ? Number(((okQty / outputQty) * 100).toFixed(2)) : 0,
    latestReportTime,
  };
}

function buildKpisByPlant(reportRows: MesReportLevelRow[]): Record<string, MesKpis> {
  const grouped = new Map<string, MesReportLevelRow[]>();

  for (const row of reportRows) {
    if (!row.plantId) continue;
    grouped.set(row.plantId, [...(grouped.get(row.plantId) ?? []), row]);
  }

  return Object.fromEntries(
    Array.from(grouped.entries()).map(([plantId, rows]) => [
      plantId,
      buildKpis(rows),
    ])
  );
}

function normalizeWorkCenters(
  rows: MesWorkCenterSourceRow[]
): MesWorkCenterRow[] {
  return rows
    .map((row) => ({
      ...row,
      outputQty: toNumber(row.outputQty),
      ngQty: toNumber(row.ngQty),
      ngRatePct: toNumber(row.ngRatePct),
      risk: riskTag(row),
    }))
    .sort((a, b) => b.ngRatePct - a.ngRatePct);
}

function buildActions(workCenters: MesWorkCenterRow[]): MesActionItem[] {
  return workCenters.slice(0, 20).map((wc) => ({
    action: "quality_risk",
    owner: "shift_supervisor",
    plantId: wc.plantId,
    workCenterCode: wc.workCenterCode,
    evidence: `${wc.ngQty}|${wc.ngRatePct}`,
    impact: String(wc.ngQty),
    confidence: wc.risk,
    timestamp: wc.latestReportTime,
    nextStep: "check_process_deviation",
  }));
}

export function buildMesOverview(params: {
  reportRows: MesReportLevelRow[];
  rankingRows: MesWorkCenterSourceRow[];
  plantId?: string;
}): MesOverviewResponse {
  const filteredReportRows = params.plantId
    ? params.reportRows.filter((row) => row.plantId === params.plantId)
    : params.reportRows;

  const filteredRankingRows = params.plantId
    ? params.rankingRows.filter((row) => row.plantId === params.plantId)
    : params.rankingRows;

  const workCenters = normalizeWorkCenters(filteredRankingRows);

  return {
    domain: "mes",
    action: "overview",
    freshness: buildFreshness(filteredReportRows),
    kpis: buildKpis(filteredReportRows),
    kpisByPlant: buildKpisByPlant(params.reportRows),
    actions: buildActions(workCenters),
    workCenters,
  };
}