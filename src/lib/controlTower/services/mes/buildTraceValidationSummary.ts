import type { MesRawDetailRow } from "../../types";

export type TraceCoverage = {
  coverageStart: string;
  coverageEnd: string;
  latestReport: string;
  evidenceRowCount: number;
  reportCount: number;
};

export type OperationSummary = {
  processCode: string;
  processName: string;

  okQty: number;
  ngQty: number;
  totalQty: number;

  qualityRatePct: number;

  reportCount: number;
};

export type ProductionOrderSummary = {
  moCode: string;

  productCode: string;
  productName: string;

  okQty: number;
  ngQty: number;
  totalQty: number;

  qualityRatePct: number;

  reportCount: number;
  latestReport: string;

  operationCount: number;

  operations: OperationSummary[];
};

function calculateQualityPct(
  okQty: number,
  ngQty: number
): number {
  const totalQty = okQty + ngQty;

  if (totalQty <= 0) {
    return 0;
  }

  return (okQty / totalQty) * 100;
}

export function buildTraceCoverage(
  rows: MesRawDetailRow[]
): TraceCoverage {
  if (rows.length === 0) {
    return {
      coverageStart: "-",
      coverageEnd: "-",
      latestReport: "-",
      evidenceRowCount: 0,
      reportCount: 0,
    };
  }

  const dates = rows
    .map((row) => row.reportDate)
    .filter(Boolean)
    .sort();

  const uniqueReports = new Set(
    rows.map((row) => row.reportId).filter(Boolean)
  );

  return {
    coverageStart: dates[0] ?? "-",
    coverageEnd: dates[dates.length - 1] ?? "-",
    latestReport: dates[dates.length - 1] ?? "-",
    evidenceRowCount: rows.length,
    reportCount: uniqueReports.size,
  };
}

export function buildOperationSummary(
  rows: MesRawDetailRow[]
): OperationSummary[] {
  const map = new Map<string, MesRawDetailRow[]>();

  rows.forEach((row) => {
    const key = [
      row.processCode ?? "",
      row.processName ?? "",
    ].join("|");

    const existing = map.get(key) ?? [];

    existing.push(row);

    map.set(key, existing);
  });

  return Array.from(map.values())
    .map((groupRows) => {
      const first = groupRows[0];

      const okQty = groupRows.reduce(
        (sum, row) => sum + row.okQty,
        0
      );

      const ngQty = groupRows.reduce(
        (sum, row) => sum + row.ngQty,
        0
      );

      const totalQty = okQty + ngQty;

      const reportCount = new Set(
        groupRows
          .map((row) => row.reportId)
          .filter(Boolean)
      ).size;

      return {
        processCode: first.processCode ?? "-",
        processName: first.processName ?? "-",

        okQty,
        ngQty,
        totalQty,

        qualityRatePct: calculateQualityPct(
          okQty,
          ngQty
        ),

        reportCount,
      };
    })
    .sort((a, b) => b.ngQty - a.ngQty);
}

export function buildProductionOrderSummary(
  rows: MesRawDetailRow[]
): ProductionOrderSummary[] {
  const map = new Map<string, MesRawDetailRow[]>();

  rows.forEach((row) => {
    const key = [
      row.plantId,
      row.workCenterCode,
      row.mitemCode,
      row.moCode,
    ].join("|");

    const existing = map.get(key) ?? [];

    existing.push(row);

    map.set(key, existing);
  });

  return Array.from(map.values())
    .map((groupRows) => {
      const first = groupRows[0];

      const okQty = groupRows.reduce(
        (sum, row) => sum + row.okQty,
        0
      );

      const ngQty = groupRows.reduce(
        (sum, row) => sum + row.ngQty,
        0
      );

      const totalQty = okQty + ngQty;

      const latestReport =
        groupRows
          .map((row) => row.reportDate)
          .sort()
          .at(-1) ?? "-";

      const reportCount = new Set(
        groupRows
          .map((row) => row.reportId)
          .filter(Boolean)
      ).size;

      const operations =
        buildOperationSummary(groupRows);

      return {
        moCode: first.moCode ?? "-",

        productCode: first.mitemCode ?? "-",
        productName: first.mitemName ?? "-",

        okQty,
        ngQty,
        totalQty,

        qualityRatePct: calculateQualityPct(
          okQty,
          ngQty
        ),

        reportCount,
        latestReport,

        operationCount: operations.length,

        operations,
      };
    })
    .sort((a, b) => b.ngQty - a.ngQty);
}