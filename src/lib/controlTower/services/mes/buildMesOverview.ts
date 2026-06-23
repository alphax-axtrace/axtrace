import type {
  MesActionItem,
  MesFreshness,
  MesKpis,
  MesOverviewResponse,
  MesProductRow,
  MesRawDetailRow,
  MesReportLevelRow,
  MesRiskLevel,
  MesWorkCenterRow,
  MesWorkCenterSourceRow,
} from "../../types";

type MesProductWithWorkCenterRow = MesProductRow & {
  plantId: string;
  plantName?: string;
  workCenterCode: string;
  workCenterName?: string;
};

const MIN_PRODUCT_OUTPUT_QTY = 50;

function toNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function riskTag(row: MesWorkCenterSourceRow): MesRiskLevel {
  if (toNumber(row.ngRatePct) >= 5 && toNumber(row.outputQty) >= 100)
    return "high";
  if (toNumber(row.ngRatePct) >= 3) return "medium";
  return "low";
}

function productRiskTag(product: MesProductRow): MesRiskLevel {
  if (product.ngRatePct >= 5 && product.outputQty >= MIN_PRODUCT_OUTPUT_QTY) {
    return "high";
  }

  if (product.ngRatePct >= 3 && product.outputQty >= MIN_PRODUCT_OUTPUT_QTY) {
    return "medium";
  }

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
    reportCount: new Set(reportRows.map((row) => row.reportId).filter(Boolean))
      .size,
  };
}

function buildKpis(reportRows: MesReportLevelRow[]): MesKpis {
  const plants = new Set(reportRows.map((row) => row.plantId).filter(Boolean));

  const uniqueReports = new Set(
    reportRows.map((row) => row.reportId).filter(Boolean),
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

function buildKpisByPlant(
  reportRows: MesReportLevelRow[],
): Record<string, MesKpis> {
  const grouped = new Map<string, MesReportLevelRow[]>();

  for (const row of reportRows) {
    if (!row.plantId) continue;
    grouped.set(row.plantId, [...(grouped.get(row.plantId) ?? []), row]);
  }

  return Object.fromEntries(
    Array.from(grouped.entries()).map(([plantId, rows]) => [
      plantId,
      buildKpis(rows),
    ]),
  );
}

function normalizeWorkCenters(
  rows: MesWorkCenterSourceRow[],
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

function buildProductRows(
  rawRows: MesRawDetailRow[],
): MesProductWithWorkCenterRow[] {
  const grouped = new Map<string, MesProductWithWorkCenterRow>();
  const poCodeMap = new Map<string, Set<string>>();

  for (const row of rawRows) {
    const plantId = toText(row.plantId);
    const workCenterCode = toText(row.workCenterCode);
    const mitemCode = toText(row.mitemCode);

    if (!plantId || !workCenterCode || !mitemCode) continue;

    const key = `${plantId}|${workCenterCode}|${mitemCode}`;

    const moCode = toText(row.moCode);

    if (moCode) {
      const existingPoSet = poCodeMap.get(key) ?? new Set<string>();
      existingPoSet.add(moCode);
      poCodeMap.set(key, existingPoSet);
    }

    const existing = grouped.get(key);

    const okQty = toNumber(row.okQty);
    const ngQty = toNumber(row.ngQty);
    const outputQty = okQty + ngQty;

    if (!existing) {
      grouped.set(key, {
        plantId,
        plantName: row.plantName,
        workCenterCode,
        workCenterName: row.workCenterName,
        mitemCode,
        mitemName: row.mitemName,
        moCode,
        outputQty,
        okQty,
        ngQty,
        ngRatePct:
          outputQty > 0 ? Number(((ngQty / outputQty) * 100).toFixed(2)) : 0,
        poCount: poCodeMap.get(key)?.size ?? 0,
        moList: Array.from(poCodeMap.get(key) ?? []),
        latestReportTime: row.reportDate,
      });
      continue;
    }

    existing.okQty += okQty;
    existing.ngQty += ngQty;
    existing.outputQty += outputQty;

    if (
      row.reportDate &&
      (!existing.latestReportTime || row.reportDate > existing.latestReportTime)
    ) {
      existing.latestReportTime = row.reportDate;
    }

    existing.ngRatePct =
      existing.outputQty > 0
        ? Number(((existing.ngQty / existing.outputQty) * 100).toFixed(2))
        : 0;

    existing.poCount = poCodeMap.get(key)?.size ?? 0;
    existing.moList = Array.from(poCodeMap.get(key) ?? []);
  }

  return Array.from(grouped.values()).sort((a, b) => {
    if (b.ngRatePct !== a.ngRatePct) return b.ngRatePct - a.ngRatePct;
    return b.ngQty - a.ngQty;
  });
}

function attachProductsToWorkCenters(params: {
  workCenters: MesWorkCenterRow[];
  productRows: MesProductWithWorkCenterRow[];
}): MesWorkCenterRow[] {
  const productMap = new Map<string, MesProductRow[]>();

  for (const product of params.productRows) {
    const key = `${product.plantId}|${product.workCenterCode}`;
    productMap.set(key, [...(productMap.get(key) ?? []), product]);
  }

  return params.workCenters.map((wc) => {
    const key = `${wc.plantId}|${wc.workCenterCode}`;
    const products = productMap.get(key) ?? [];

    return {
      ...wc,
      products,
    };
  });
}

function getTopProductForWorkCenter(
  wc: MesWorkCenterRow,
): MesProductRow | undefined {
  return (wc.products ?? [])
    .filter((product) => product.outputQty >= MIN_PRODUCT_OUTPUT_QTY)
    .sort((a, b) => {
      if (b.ngRatePct !== a.ngRatePct) return b.ngRatePct - a.ngRatePct;
      return b.ngQty - a.ngQty;
    })[0];
}

function buildActions(workCenters: MesWorkCenterRow[]): MesActionItem[] {
  return workCenters.slice(0, 20).map((wc) => {
    const topProduct = getTopProductForWorkCenter(wc);
    const confidence = topProduct ? productRiskTag(topProduct) : wc.risk;

    return {
      action: topProduct ? "product_quality_risk" : "quality_risk",
      owner: "shift_supervisor",
      plantId: wc.plantId,
      workCenterCode: wc.workCenterCode,
      evidence: topProduct
        ? `${wc.ngQty}|${wc.ngRatePct}|${topProduct.mitemCode}|${topProduct.ngRatePct}`
        : `${wc.ngQty}|${wc.ngRatePct}`,
      impact: topProduct ? String(topProduct.ngQty) : String(wc.ngQty),
      confidence,
      timestamp: topProduct?.latestReportTime ?? wc.latestReportTime,
      nextStep: topProduct
        ? "check_product_process_operator_trace"
        : "check_process_deviation",

      productCode: topProduct?.mitemCode,
      productName: topProduct?.mitemName,
      productNgRatePct: topProduct?.ngRatePct,
      productOutputQty: topProduct?.outputQty,
      productNgQty: topProduct?.ngQty,
    };
  });
}

export function buildMesOverview(params: {
  reportRows: MesReportLevelRow[];
  rankingRows: MesWorkCenterSourceRow[];
  rawRows?: MesRawDetailRow[];
  plantId?: string;
}): MesOverviewResponse {
  const filteredReportRows = params.plantId
    ? params.reportRows.filter((row) => row.plantId === params.plantId)
    : params.reportRows;

  const filteredRankingRows = params.plantId
    ? params.rankingRows.filter((row) => row.plantId === params.plantId)
    : params.rankingRows;

  const filteredRawRows = params.plantId
    ? (params.rawRows ?? []).filter((row) => row.plantId === params.plantId)
    : (params.rawRows ?? []);

  const productRows = buildProductRows(filteredRawRows);

  const workCenters = attachProductsToWorkCenters({
    workCenters: normalizeWorkCenters(filteredRankingRows),
    productRows,
  });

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
