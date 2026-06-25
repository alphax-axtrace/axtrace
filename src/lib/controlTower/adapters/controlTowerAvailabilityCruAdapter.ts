import type {
  AvailabilityOverviewResponse,
  AvailabilityTraceResponse,
  AvailabilityValidationResponse,
  AvailabilityWorkCenterResponse,
  ControlTowerAdapter,
  ControlTowerTraceParams,
} from "../types";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

type CruRecord = Record<string, unknown>;

type AvailabilityEntity =
  | "availability_overview"
  | "availability_work_center"
  | "availability_trace"
  | "availability_validation";

function toString(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  return 0;
}

function toBoolean(value: unknown): boolean {
  return value === true;
}

function extractItems(result: unknown): {
  items: CruRecord[];
  cursor?: string;
} {
  if (typeof result !== "object" || result === null || !("data" in result)) {
    return { items: [] };
  }

  const outer = result as { data?: unknown };

  if (
    typeof outer.data !== "object" ||
    outer.data === null ||
    !("data" in outer.data)
  ) {
    return { items: [] };
  }

  const inner = outer.data as {
    data?: {
      items?: unknown;
      next_cursor?: unknown;
    };
  };

  const items = Array.isArray(inner.data?.items)
    ? inner.data.items.filter(
        (item): item is CruRecord =>
          typeof item === "object" && item !== null && !Array.isArray(item),
      )
    : [];

  const cursor =
    typeof inner.data?.next_cursor === "string"
      ? inner.data.next_cursor
      : undefined;

  return { items, cursor };
}

async function postCru(
  tenantId: string,
  entity: AvailabilityEntity,
  payload: Record<string, unknown>,
): Promise<{
  items: CruRecord[];
  cursor?: string;
}> {
  const result = await runAxCruAction({
    tenant: tenantId,
    actor: "runtime_workspace",
    body: {
      agent: "control_tower",
      entity,
      action: "list",
      payload,
    },
  });

  return extractItems(result);
}

function buildOverviewResponse(
  rows: CruRecord[],
  cursor?: string,
): AvailabilityOverviewResponse {
  return {
    domain: "mes",
    action: "availability_overview",
    cursor,
    items: rows.map((row) => ({
      plant: toString(row.plant),
      plantCode: toString(row.plant_code),
      plantName: toString(row.plant_name),

      kpiLabel: toString(row.kpi_label),
      formula: toString(row.formula),
      availabilityFormula: toString(row.availability_formula),

      runtimeHours: toNumber(row.runtime_hours),
      holdHour: toNumber(row.hold_hour),
      trackedHour: toNumber(row.tracked_hour),

      plannedProductionHour: toNumber(row.planned_production_hour),
      productionUtilizationPct: toNumber(row.production_utilization_pct),
      availabilityPct: toNumber(row.availability_pct),

      runtimeCount: toNumber(row.runtime_count),
      noRuntimeCount: toNumber(row.no_runtime_count),
      calculatedRuntimeCount: toNumber(row.calculated_runtime_count),
      longRuntimeReviewCount: toNumber(row.long_runtime_review_count),
      masterDataReviewCount: toNumber(row.master_data_review_count),
      openRuntimeReviewCount: toNumber(row.open_runtime_review_count),
      reviewRequiredCount: toNumber(row.review_required_count),

      rawEvidenceCount: toNumber(row.raw_evidence_count),
      latestActivityTime: toString(row.latest_activity_time),

      source: toString(row.source),
      sourceType: toString(row.source_type),
      jobId: toString(row.job_id),

      createdAt: toString(row.created_at),
      updatedAt: toString(row.updated_at),
      lastIngestedAt: toString(row.last_ingested_at),
    })),
  };
}

function buildWorkCenterResponse(
  rows: CruRecord[],
  cursor?: string,
): AvailabilityWorkCenterResponse {
  return {
    domain: "mes",
    action: "availability_work_center",
    cursor,
    items: rows.map((row) => ({
      plant: toString(row.plant),
      plantCode: toString(row.plant_code),
      plantName: toString(row.plant_name),

      workCenterId: toString(row.work_center_id),
      workCenterCode: toString(row.work_center_code),
      workCenterName: toString(row.work_center_name),

      kpiLabel: toString(row.kpi_label),
      formula: toString(row.formula),
      availabilityFormula: toString(row.availability_formula),

      runtimeHours: toNumber(row.runtime_hours),
      holdHour: toNumber(row.hold_hour),
      trackedHour: toNumber(row.tracked_hour),

      plannedProductionHour: toNumber(row.planned_production_hour),
      productionUtilizationPct: toNumber(row.production_utilization_pct),
      availabilityPct: toNumber(row.availability_pct),

      runtimeCount: toNumber(row.runtime_count),
      noRuntimeCount: toNumber(row.no_runtime_count),
      calculatedRuntimeCount: toNumber(row.calculated_runtime_count),
      longRuntimeReviewCount: toNumber(row.long_runtime_review_count),
      masterDataReviewCount: toNumber(row.master_data_review_count),
      openRuntimeReviewCount: toNumber(row.open_runtime_review_count),
      reviewRequiredCount: toNumber(row.review_required_count),

      workcenterMasterOkCount: toNumber(row.workcenter_master_ok_count),
      workcenterMasterReviewCount: toNumber(row.workcenter_master_review_count),

      rawEvidenceCount: toNumber(row.raw_evidence_count),
      latestActivityTime: toString(row.latest_activity_time),

      source: toString(row.source),
      sourceType: toString(row.source_type),
      jobId: toString(row.job_id),

      createdAt: toString(row.created_at),
      updatedAt: toString(row.updated_at),
      lastIngestedAt: toString(row.last_ingested_at),
    })),
  };
}

function buildTraceResponse(
  rows: CruRecord[],
  cursor?: string,
): AvailabilityTraceResponse {
  return {
    domain: "mes",
    action: "availability_trace",
    cursor,
    items: rows.map((row) => ({
      plant: toString(row.plant),
      plantCode: toString(row.plant_code),
      plantName: toString(row.plant_name),

      runtimeId: toString(row.runtime_id),
      reportId: toString(row.report_id),
      workDate: toString(row.work_date),

      runtimeWorkstationId: toString(row.runtime_workstation_id),
      runtimeWorkstationCode: toString(row.runtime_workstation_code),

      workStartTime: toString(row.work_start_time),
      workEndTime: toString(row.work_end_time),

      runtimeHours: toNumber(row.runtime_hours),
      holdHour: toNumber(row.hold_hour),

      reportWipQty: toNumber(row.report_wip_qty),
      totalRuntimeWipQty: toNumber(row.total_runtime_wip_qty),

      allocatedRuntimeHour: toNumber(row.allocated_runtime_hour),
      allocatedHoldHour: toNumber(row.allocated_hold_hour),

      reportBillNo: toString(row.report_bill_no),
      reportDate: toString(row.report_date),

      cMoId: toString(row.c_mo_id),
      joNo: toString(row.jo_no),
      moCode: toString(row.mo_code),
      erpNo: toString(row.erp_no),
      soNo: toString(row.so_no),
      moState: toString(row.mo_state),

      mMitemId: toString(row.m_mitem_id),
      productCode: toString(row.product_code),
      productName: toString(row.product_name),
      mitemCode: toString(row.mitem_code),
      mitemName: toString(row.mitem_name),

      processCode: toString(row.process_code),
      processName: toString(row.process_name),

      workCenterCode: toString(row.work_center_code),
      workCenterName: toString(row.work_center_name),

      workstationCode: toString(row.workstation_code),
      workstationName: toString(row.workstation_name),

      okQty: toNumber(row.ok_qty),
      ngQty: toNumber(row.ng_qty),
      totalQty: toNumber(row.total_qty),

      matchStatus: toString(row.match_status),

      rawEvidenceSk: toString(row.raw_evidence_sk),
      sourceFile: toString(row.source_file),
      sourceRowIndex: toNumber(row.source_row_index),

      source: toString(row.source),
      sourceType: toString(row.source_type),
      sourceTable: toString(row.source_table),
      jobId: toString(row.job_id),

      createdAt: toString(row.created_at),
      updatedAt: toString(row.updated_at),
      lastIngestedAt: toString(row.last_ingested_at),
    })),
  };
}

function buildValidationResponse(
  rows: CruRecord[],
  cursor?: string,
): AvailabilityValidationResponse {
  return {
    domain: "mes",
    action: "availability_validation",
    cursor,
    items: rows.map((row) => ({
      runtimeId: toString(row.runtime_id),
      workDate: toString(row.work_date),

      workstationId: toString(row.workstation_id),
      workstationCode: toString(row.workstation_code),

      workStartTime: toString(row.work_start_time),
      workEndTime: toString(row.work_end_time),

      runtimeHours: toNumber(row.runtime_hours),
      holdHour: toNumber(row.hold_hour),

      matchedWipCount: toNumber(row.matched_wip_count),
      matchedReportCount: toNumber(row.matched_report_count),

      minDiffSeconds: toNumber(row.min_diff_seconds),
      avgDiffSeconds: toNumber(row.avg_diff_seconds),
      maxDiffSeconds: toNumber(row.max_diff_seconds),

      validationStatus: toString(row.validation_status),
      severity: toString(row.severity),
      queueStatus: toString(row.queue_status),
      createValidationCase: toBoolean(row.create_validation_case),

      rawEvidenceSk: toString(row.raw_evidence_sk),
      sourceFile: toString(row.source_file),
      sourceRowIndex: toNumber(row.source_row_index),

      source: toString(row.source),
      sourceType: toString(row.source_type),
      sourceTable: toString(row.source_table),
      jobId: toString(row.job_id),

      createdAt: toString(row.created_at),
      updatedAt: toString(row.updated_at),
      lastIngestedAt: toString(row.last_ingested_at),
    })),
  };
}

export function createAvailabilityCruAdapter(
  tenantId: string,
): ControlTowerAdapter {
  return {
    getOverview: async () => {
      throw new Error("Not supported in availability adapter");
    },

    getTrace: async () => {
      throw new Error("Not supported in availability adapter");
    },

    getAvailabilityOverview: async (params) => {
      const result = await postCru(tenantId, "availability_overview", {
        plant: params.plant,
        limit: params.limit ?? 50,
        cursor: params.cursor,
      });

      return buildOverviewResponse(result.items, result.cursor);
    },

    getAvailabilityWorkCenters: async (params) => {
      const result = await postCru(tenantId, "availability_work_center", {
        plant: params.plant,
        limit: params.limit ?? 500,
        cursor: params.cursor,
      });

      return buildWorkCenterResponse(result.items, result.cursor);
    },

    getAvailabilityTrace: async (params: ControlTowerTraceParams) => {
      const result = await postCru(tenantId, "availability_trace", {
        plant: params.plantId,
        work_center_code: params.workCenterCode,
        mitem_code: params.mitemCode,
        date_from: params.dateFrom,
        date_to: params.dateTo,
        mo_code: params.moCode,
        limit: 500,
        max_pages: 5,
      });

      return buildTraceResponse(result.items, result.cursor);
    },

    getAvailabilityValidation: async (params) => {
      const result = await postCru(tenantId, "availability_validation", {
        plant: params.plant,
        limit: params.limit ?? 500,
        cursor: params.cursor,
        max_pages: 5,
      });

      return buildValidationResponse(result.items, result.cursor);
    },
  };
}
