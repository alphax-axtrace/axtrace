import type { ValidationCase } from "@/lib/controlTower/types";

export type PerformanceApplyScope = "group" | "mo";

export type PerformanceValidationEvidence = {
  moCode: string;
  productCode: string;
  productName: string;
  processCode: string;
  processName: string;
  workCenterCode: string;
  workCenterName: string;
  actualOutputQty: number;
  runtimeHours: number;
  standardUph: number;
};

export type PerformancePreview = {
  expectedOutputQty: number;
  performancePct: number | null;
};

function readEvidenceText(item: ValidationCase, key: string): string {
  const value = item.evidence_snapshot[key];

  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return "";
}

function readEvidenceNumber(item: ValidationCase, key: string): number {
  const rawValue = readEvidenceText(item, key);
  const value = Number(rawValue);

  return Number.isFinite(value) ? value : 0;
}

export function readPerformanceEvidence(
  item: ValidationCase,
): PerformanceValidationEvidence {
  return {
    moCode: readEvidenceText(item, "mo_code"),
    productCode: readEvidenceText(item, "mitem_code"),
    productName: readEvidenceText(item, "mitem_name"),
    processCode: readEvidenceText(item, "mes_process_code"),
    processName: readEvidenceText(item, "mes_process_name"),
    workCenterCode: readEvidenceText(item, "mes_workcenter_code"),
    workCenterName: readEvidenceText(item, "mes_workcenter_name"),
    actualOutputQty: readEvidenceNumber(item, "actual_output_qty"),
    runtimeHours: readEvidenceNumber(item, "runtime_hours"),
    standardUph: readEvidenceNumber(item, "standard_output_per_hour"),
  };
}

export function buildPerformanceGroupKey(item: ValidationCase): string {
  const evidence = readPerformanceEvidence(item);

  return [
    item.plant,
    evidence.productCode,
    evidence.processCode,
    evidence.workCenterCode,
  ].join("|");
}

export function calculatePerformancePreview(
  actualOutputQty: number,
  runtimeHours: number,
  standardUph: number,
): PerformancePreview {
  const expectedOutputQty = runtimeHours * standardUph;

  if (expectedOutputQty <= 0) {
    return {
      expectedOutputQty,
      performancePct: null,
    };
  }

  return {
    expectedOutputQty,
    performancePct: (actualOutputQty / expectedOutputQty) * 100,
  };
}

export function findRelatedPerformanceCases(
  cases: ValidationCase[],
  selectedCase: ValidationCase,
  scope: PerformanceApplyScope,
): ValidationCase[] {
  const selectedEvidence = readPerformanceEvidence(selectedCase);

  if (scope === "mo") {
    return cases.filter((item) => {
      const evidence = readPerformanceEvidence(item);

      return (
        item.domain === "performance" &&
        item.status !== "resolved" &&
        evidence.moCode === selectedEvidence.moCode
      );
    });
  }

  const selectedGroupKey = buildPerformanceGroupKey(selectedCase);

  return cases.filter(
    (item) =>
      item.domain === "performance" &&
      item.status !== "resolved" &&
      buildPerformanceGroupKey(item) === selectedGroupKey,
  );
}
