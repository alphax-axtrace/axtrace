import { runAxCruAction } from "@/lib/axCru/runAxCruAction";
import { resolveControlTowerAdapter } from "./adapterSelector";
import type {
  ControlTowerAdapter,
  ControlTowerRunInput,
  ControlTowerRunResult,
  MoPerformanceRiskResponse,
  PerformanceOverviewResponse,
  PerformanceTraceResponse,
  PerformanceWorkCenterResponse,
} from "./types";

type CruEnvelope = {
  ok: boolean;
  data?: {
    ok: boolean;
    data?: {
      items?: unknown;
      next_cursor?: unknown;
    };
    error?: {
      message?: string;
    };
  };
  error?:
    | string
    | {
        message?: string;
      };
  message?: string;
};

type CruRecord = Record<string, unknown>;

function toStringValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return "";
}

function toNumberValue(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function flattenCruItems(items: unknown): CruRecord[] {
  if (Array.isArray(items)) {
    return items.filter(
      (item): item is CruRecord =>
        typeof item === "object" && item !== null && !Array.isArray(item),
    );
  }

  if (typeof items === "object" && items !== null && !Array.isArray(items)) {
    return Object.values(items).flatMap((value) => {
      if (!Array.isArray(value)) return [];

      return value.filter(
        (item): item is CruRecord =>
          typeof item === "object" && item !== null && !Array.isArray(item),
      );
    });
  }

  return [];
}

function getCruError(payload: CruEnvelope): string {
  if (typeof payload.error === "string") return payload.error;

  return (
    payload.error?.message ||
    payload.data?.error?.message ||
    payload.message ||
    "control_tower_performance_cru_failed"
  );
}

function cursorFromEnvelope(payload: CruEnvelope): string | undefined {
  const cursor = payload.data?.data?.next_cursor;
  return typeof cursor === "string" && cursor.length > 0 ? cursor : undefined;
}

async function runPerformanceCruList(
  tenantId: string,
  entity:
    | "performance_overview"
    | "performance_work_center"
    | "mo_performance_risk"
    | "performance_trace",
  payload: Record<string, unknown>,
): Promise<{
  rows: CruRecord[];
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

  const envelope = result as unknown as CruEnvelope;

  if (!envelope.ok || !envelope.data?.ok) {
    throw new Error(getCruError(envelope));
  }

  return {
    rows: flattenCruItems(envelope.data.data?.items),
    cursor: cursorFromEnvelope(envelope),
  };
}

async function runPerformanceAction(
  input: ControlTowerRunInput,
): Promise<ControlTowerRunResult> {
  const { tenantId, action, filters } = input;

  const plant =
    filters?.plantId && filters.plantId !== "all" ? filters.plantId : undefined;

  if (action === "performance_overview") {
    const result = await runPerformanceCruList(
      tenantId,
      "performance_overview",
      {
        plant,
        limit: filters?.limit ?? 20,
        cursor: filters?.cursor,
      },
    );

    const data: PerformanceOverviewResponse = {
      domain: "mes",
      action: "performance_overview",
      cursor: result.cursor,
      items: result.rows.map((row) => ({
        plant: toStringValue(row.plant),
        plantName: toStringValue(row.plant_name),

        actualOutputQty: toNumberValue(row.actual_output_qty),
        runtimeHours: toNumberValue(row.runtime_hours),
        expectedOutputQty: toNumberValue(row.expected_output_qty),

        earnedStandardHours: toNumberValue(row.earned_standard_hours),
        idealProductionTimeHours: toNumberValue(
          row.ideal_production_time_hours,
        ),

        performancePct: toNumberValue(row.performance_pct),
        performanceCappedPct: toNumberValue(row.performance_capped_pct),
        performanceFormula: toStringValue(row.performance_formula),

        reviewRequiredPct: toNumberValue(row.review_required_pct),
        readyRows: toNumberValue(row.ready_rows),
        rowCount: toNumberValue(row.row_count),

        runtimeSource: toStringValue(row.runtime_source),
        standardUphSource: toStringValue(row.standard_uph_source),
        standardOutputPerHour: toNumberValue(row.standard_output_per_hour),

        mappingStatus: toStringValue(row.mapping_status),
        mappingConfidence: toStringValue(row.mapping_confidence),
        performanceStatus: toStringValue(row.performance_status),

        latestActivityTime: toStringValue(row.latest_activity_time),
      })),
    };

    return { ok: true, data };
  }

  if (action === "performance_work_center") {
    const result = await runPerformanceCruList(
      tenantId,
      "performance_work_center",
      {
        plant,
        limit: filters?.limit ?? 100,
        cursor: filters?.cursor,
      },
    );

    const data: PerformanceWorkCenterResponse = {
      domain: "mes",
      action: "performance_work_center",
      cursor: result.cursor,
      items: result.rows.map((row) => ({
        plant: toStringValue(row.plant),
        plantName: toStringValue(row.plant_name),

        workCenterCode: toStringValue(row.work_center_code),
        workCenterName: toStringValue(row.work_center_name),

        actualOutputQty: toNumberValue(row.actual_output_qty),
        runtimeHours: toNumberValue(row.runtime_hours),
        expectedOutputQty: toNumberValue(row.expected_output_qty),

        earnedStandardHours: toNumberValue(row.earned_standard_hours),
        idealProductionTimeHours: toNumberValue(
          row.ideal_production_time_hours,
        ),

        performancePct: toNumberValue(row.performance_pct),
        performanceCappedPct: toNumberValue(row.performance_capped_pct),
        performanceFormula: toStringValue(row.performance_formula),

        reviewRequiredPct: toNumberValue(row.review_required_pct),
        readyRows: toNumberValue(row.ready_rows),
        rowCount: toNumberValue(row.row_count),

        workstationCount: toNumberValue(row.workstation_count),
        processCount: toNumberValue(row.process_count),

        runtimeSource: toStringValue(row.runtime_source),
        standardUphSource: toStringValue(row.standard_uph_source),

        mappingStatus: toStringValue(row.mapping_status),
        mappingConfidence: toStringValue(row.mapping_confidence),
        performanceStatus: toStringValue(row.performance_status),

        latestActivityTime: toStringValue(row.latest_activity_time),
      })),
    };

    return { ok: true, data };
  }

  if (action === "mo_performance_risk") {
    const result = await runPerformanceCruList(
      tenantId,
      "mo_performance_risk",
      {
        plant,
        limit: filters?.limit ?? 50,
        cursor: filters?.cursor,
      },
    );

    const data: MoPerformanceRiskResponse = {
      domain: "mes",
      action: "mo_performance_risk",
      cursor: result.cursor,
      items: result.rows.map((row) => ({
        plant: toStringValue(row.plant),
        workCenterCode: toStringValue(
          row.work_center_code ||
            row.workcenter_code ||
            row.mes_workcenter_code,
        ),

        workCenterName: toStringValue(
          row.work_center_name ||
            row.workcenter_name ||
            row.mes_workcenter_name,
        ),
        moCode: toStringValue(row.mo_code),
        mitemCode: toStringValue(row.mitem_code),
        mitemName: toStringValue(row.mitem_name),

        actualOutputQty: toNumberValue(row.actual_output_qty),
        expectedOutputQty: toNumberValue(row.expected_output_qty),
        runtimeHours: toNumberValue(row.runtime_hours),

        earnedStandardHours: toNumberValue(row.earned_standard_hours),
        idealProductionTimeHours: toNumberValue(
          row.ideal_production_time_hours,
        ),

        performancePct: toNumberValue(row.performance_pct),
        performanceCappedPct: toNumberValue(row.performance_capped_pct),
        performanceFormula: toStringValue(row.performance_formula),

        riskLevel: toStringValue(row.risk_level),
        reviewRequiredPct: toNumberValue(row.review_required_pct),

        mappingStatus: toStringValue(row.mapping_status),
        mappingConfidence: toStringValue(row.mapping_confidence),
        performanceStatus: toStringValue(row.performance_status),

        runtimeSource: toStringValue(row.runtime_source),
        standardUphSource: toStringValue(row.standard_uph_source),
        standardOutputPerHour: toNumberValue(row.standard_output_per_hour),

        readyRows: toNumberValue(row.ready_rows),
        rowCount: toNumberValue(row.row_count),
      })),
    };

    return { ok: true, data };
  }

  if (action === "performance_trace") {
    if (!filters?.moCode && !filters?.workCenterCode) {
      return { ok: false, error: "missing_performance_trace_filter" };
    }

    const result = await runPerformanceCruList(tenantId, "performance_trace", {
      plant,
      mo_code: filters.moCode,
      work_center_code: filters.workCenterCode,
      limit: filters?.limit ?? 50,
      cursor: filters?.cursor,
    });

    const data: PerformanceTraceResponse = {
      domain: "mes",
      action: "performance_trace",
      cursor: result.cursor,
      items: result.rows.map((row) => ({
        plant: toStringValue(row.plant),
        moCode: toStringValue(row.mo_code),

        mesProcessName: toStringValue(row.mes_process_name),
        mesWorkcenterCode: toStringValue(row.mes_workcenter_code),
        mesWorkcenterName: toStringValue(row.mes_workcenter_name),
        mesWorkstationCode: toStringValue(row.mes_workstation_code),
        mesWorkstationName: toStringValue(row.mes_workstation_name),

        erpProcessCode: toStringValue(row.erp_process_code),
        erpProcessName: toStringValue(row.erp_process_name),
        erpWorkcenterCode: toStringValue(row.erp_workcenter_code),
        erpWorkcenterName: toStringValue(row.erp_workcenter_name),

        standardOutputPerHour: toNumberValue(row.standard_output_per_hour),
        runtimeHours: toNumberValue(row.runtime_hours),
        actualOutputQty: toNumberValue(row.actual_output_qty),
        expectedOutputQty: toNumberValue(row.expected_output_qty),

        earnedStandardHours: toNumberValue(row.earned_standard_hours),
        idealProductionTimeHours: toNumberValue(
          row.ideal_production_time_hours,
        ),

        performancePct: toNumberValue(row.performance_pct),
        performanceCappedPct: toNumberValue(row.performance_capped_pct),
        performanceFormula: toStringValue(row.performance_formula),

        runtimeSource: toStringValue(row.runtime_source),
        standardUphSource: toStringValue(row.standard_uph_source),

        mappingConfidence: toStringValue(row.mapping_confidence),
        mappingStatus: toStringValue(row.mapping_status),
        performanceStatus: toStringValue(row.performance_status),
      })),
    };

    return { ok: true, data };
  }

  return { ok: false, error: "unsupported_performance_action" };
}

async function runWithAdapter(
  adapter: ControlTowerAdapter,
  input: ControlTowerRunInput,
): Promise<ControlTowerRunResult> {
  const { action, filters } = input;

  if (action === "overview") {
    const data = await adapter.getOverview();
    return { ok: true, data };
  }

  if (action === "trace") {
    if (!filters?.plantId || !filters?.workCenterCode) {
      return { ok: false, error: "missing_filters" };
    }

    const data = await adapter.getTrace({
      plantId: filters.plantId,
      workCenterCode: filters.workCenterCode,
      mitemCode: filters.mitemCode,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      moCode: filters.moCode,
      maskOperator: true,
    });

    return { ok: true, data };
  }

  return { ok: false, error: "unsupported_action" };
}

export async function runControlTowerAction(
  input: ControlTowerRunInput,
): Promise<ControlTowerRunResult> {
  const { tenantId, domain, action } = input;

  if (domain === "quality_work_center") {
    const adapter = resolveControlTowerAdapter(tenantId, domain);

    if (action === "trace") {
      return await runWithAdapter(adapter, input);
    }

    if (!adapter.getQualityWorkCenters) {
      return { ok: false, error: "quality_not_supported" };
    }

    const data = await adapter.getQualityWorkCenters(input.filters ?? {});

    return {
      ok: true,
      data,
    };
  }
  if (domain === "availability") {
    const adapter = resolveControlTowerAdapter(tenantId, domain);
    const filters = input.filters ?? {};

    const plant =
      filters.plantId && filters.plantId !== "all"
        ? filters.plantId
        : undefined;

    if (action === "availability_overview") {
      if (!adapter.getAvailabilityOverview) {
        return { ok: false, error: "availability_overview_not_supported" };
      }

      const data = await adapter.getAvailabilityOverview({
        plant,
        limit: filters.limit,
        cursor: filters.cursor,
      });

      return { ok: true, data };
    }

    if (action === "availability_work_center") {
      if (!adapter.getAvailabilityWorkCenters) {
        return { ok: false, error: "availability_work_center_not_supported" };
      }

      const data = await adapter.getAvailabilityWorkCenters({
        plant,
        limit: filters.limit,
        cursor: filters.cursor,
      });

      return { ok: true, data };
    }

    if (action === "availability_trace") {
      if (!adapter.getAvailabilityTrace) {
        return { ok: false, error: "availability_trace_not_supported" };
      }

      const data = await adapter.getAvailabilityTrace({
        plantId: plant ?? "",
        workCenterCode: filters.workCenterCode ?? "",
        mitemCode: filters.mitemCode,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        moCode: filters.moCode,
        maskOperator: true,
      });

      return { ok: true, data };
    }

    if (action === "availability_validation") {
      if (!adapter.getAvailabilityValidation) {
        return { ok: false, error: "availability_validation_not_supported" };
      }

      const data = await adapter.getAvailabilityValidation({
        plant,
        limit: filters.limit,
        cursor: filters.cursor,
      });

      return { ok: true, data };
    }

    return { ok: false, error: "unsupported_availability_action" };
  }
  if (!tenantId) return { ok: false, error: "missing_tenant" };
  if (!domain) return { ok: false, error: "missing_domain" };

  try {
    if (
      action === "performance_overview" ||
      action === "performance_work_center" ||
      action === "mo_performance_risk" ||
      action === "performance_trace"
    ) {
      return await runPerformanceAction(input);
    }

    const adapter = resolveControlTowerAdapter(tenantId, domain);
    return await runWithAdapter(adapter, input);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "control_tower_failed",
    };
  }
}
