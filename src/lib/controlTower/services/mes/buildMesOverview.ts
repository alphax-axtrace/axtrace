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

function formatMoney(value: number): string {
  return `~$${Math.round(value).toLocaleString()}`;
}

function riskTag(row: MesWorkCenterSourceRow): MesRiskLevel {
  if (row.ngRatePct >= 5 && row.outputQty >= 100) return "high";
  if (row.ngRatePct >= 3) return "medium";
  return "low";
}

function buildFreshness(reportRows: MesReportLevelRow[]): MesFreshness {
  const dates = reportRows
    .map((row) => row.reportDate)
    .filter(Boolean)
    .sort();

  const latest = dates.at(-1) ?? "";

  return {
    status: reportRows.length > 0 ? "complete" : "partial",
    coverageStart: dates[0] ?? "",
    coverageEnd: latest,
    latest,
    source: "MES Snapshot",
    lastRefreshed: new Date().toISOString(),
  };
}

function buildKpis(reportRows: MesReportLevelRow[]): MesKpis {
  const plants = new Set(reportRows.map((row) => row.plantId).filter(Boolean));

  const okQty = reportRows.reduce((sum, row) => sum + toNumber(row.okQty), 0);
  const ngQty = reportRows.reduce((sum, row) => sum + toNumber(row.ngQty), 0);
  const total = okQty + ngQty;

  const latestReportTime =
    reportRows
      .map((row) => row.reportDate)
      .filter(Boolean)
      .sort()
      .at(-1) ?? "";

  return {
    activePlants: plants.size,
    reportCount: reportRows.length,
    qualityRatePct: total > 0 ? Number(((okQty / total) * 100).toFixed(2)) : 0,
    latestReportTime,
  };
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
  const unitCostPlaceholder = 20;

  return workCenters.slice(0, 3).map((wc) => ({
    action: `Investigate NG spike at ${wc.plantId} ${wc.workCenterCode}`,
    owner: `Shift Supervisor (${wc.plantId})`,
    plantId: wc.plantId,
    workCenterCode: wc.workCenterCode,
    evidence: `NG ${wc.ngQty}, NG rate ${wc.ngRatePct}%`,
    impact: `${wc.ngQty} NG (${formatMoney(wc.ngQty * unitCostPlaceholder)})`,
    confidence: wc.risk,
    timestamp: wc.latestReportTime,
    nextStep: "Check process deviation and operator reporting details",
  }));
}

export function buildMesOverview(params: {
  reportRows: MesReportLevelRow[];
  rankingRows: MesWorkCenterSourceRow[];
}): MesOverviewResponse {
  const workCenters = normalizeWorkCenters(params.rankingRows);

  return {
    domain: "mes",
    action: "overview",
    freshness: buildFreshness(params.reportRows),
    kpis: buildKpis(params.reportRows),
    actions: buildActions(workCenters),
    workCenters,
  };
}