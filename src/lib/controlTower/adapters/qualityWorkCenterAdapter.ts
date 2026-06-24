import type {
  ControlTowerAdapter,
  QualityWorkCenterResponse,
  QualityWorkCenterRow,
  QualityProductRow,
  MesRiskLevel,
  MesTraceResponse,
  ControlTowerTraceParams,
} from "../types";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";
import { buildQualityTraceRows } from "./mappers/buildQualityTraceRows";

type CruRecord = Record<string, unknown>;

function toString(value: unknown): string {
  return typeof value === "string"
    ? value
    : typeof value === "number"
      ? String(value)
      : "";
}

function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  return 0;
}

function riskFromNgRate(rate: number): MesRiskLevel {
  if (rate >= 5) return "high";
  if (rate >= 1) return "medium";
  return "low";
}

function extractItems(result: unknown): CruRecord[] {
  if (typeof result !== "object" || result === null || !("data" in result)) {
    return [];
  }

  const outer = result as { data?: unknown };

  if (
    typeof outer.data !== "object" ||
    outer.data === null ||
    !("data" in outer.data)
  ) {
    return [];
  }

  const inner = outer.data as {
    data?: { items?: unknown };
  };

  const items = inner.data?.items;

  if (!Array.isArray(items)) return [];

  return items.filter(
    (i): i is CruRecord => typeof i === "object" && i !== null,
  );
}

async function postCru(
  tenantId: string,
  entity: "work_center" | "trace",
  payload: Record<string, unknown>,
): Promise<CruRecord[]> {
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

function buildQualityProducts(products: unknown): QualityProductRow[] {
  if (!Array.isArray(products)) return [];

  return products.map((p) => {
    const row = p as CruRecord;

    return {
      entityType: "WORK_CENTER_PRODUCT",
      recordStatus: "ACTIVE",

      rawEvidenceSk: toString(row.raw_evidence_sk),
      sqlDefinitionSk: toString(row.sql_definition_sk),
      sqlChecksumSha256: toString(row.sql_checksum_sha256),
      checksumSha256: toString(row.checksum_sha256),

      mitemCode: toString(row.mitemCode) || toString(row.mitem_code),
      mitemName: toString(row.mitemName) || toString(row.mitem_name),

      moCode: toString(row.moCode) || toString(row.mo_code),

      processCode: toString(row.processCode) || toString(row.process_code),
      processName: toString(row.processName) || toString(row.process_name),

      okQty: toNumber(row.okQty) || toNumber(row.ok_qty),
      ngQty: toNumber(row.ngQty) || toNumber(row.ng_qty),
      outputQty:
        toNumber(row.outputQty) ||
        toNumber(row.totalQty) ||
        toNumber(row.total_qty),

      qualityRatePct: toNumber(row.qualityRatePct) || toNumber(row.quality_pct),
      ngRatePct: toNumber(row.ngRatePct) || toNumber(row.ng_rate_pct),

      poCount: toNumber(row.poCount) || toNumber(row.po_count),

      moList: Array.isArray(row.moList)
        ? row.moList.filter((v): v is string => typeof v === "string")
        : Array.isArray(row.mo_list)
          ? row.mo_list.filter((v): v is string => typeof v === "string")
          : [],

      latestReportTime:
        toString(row.latestReportTime) || toString(row.latest_report_time),
    };
  });
}

function buildQualityWorkCenters(rows: CruRecord[]): QualityWorkCenterRow[] {
  return rows.map((row) => {
    const okQty = toNumber(row.ok_qty);
    const ngQty = toNumber(row.ng_qty);
    const outputQty = okQty + ngQty;

    const ngRate = outputQty > 0 ? (ngQty / outputQty) * 100 : 0;

    const qualityRate = outputQty > 0 ? (okQty / outputQty) * 100 : 0;

    return {
      pk: toString(row.pk),
      sk: toString(row.sk),

      tenant_id: toString(row.tenant_id),
      agent: "control_tower",
      entity_type: "WORK_CENTER_RISK",
      record_status: "ACTIVE",

      plant: toString(row.plant),
      plant_name: toString(row.plant_name),

      work_center_code: toString(row.work_center_code),
      work_center_name: toString(row.work_center_name),

      report_count: toNumber(row.report_count),

      ok_qty: okQty,
      ng_qty: ngQty,
      total_output_qty: outputQty,

      quality_rate_pct: qualityRate,
      ng_rate_pct: ngRate,

      latest_report_time: toString(row.latest_report_time),

      products: buildQualityProducts(row.products),

      po_list: Array.isArray(row.po_list)
        ? row.po_list.filter((v): v is string => typeof v === "string")
        : [],

      source: "RAW_EVIDENCE",
      source_type: "FACT_QUALITY_PO_LEVEL",

      job_id: toString(row.job_id),
      last_ingested_at: toString(row.last_ingested_at),

      raw_evidence_sk: toString(row.raw_evidence_sk),
      sql_definition_sk: toString(row.sql_definition_sk),
      sql_checksum_sha256: toString(row.sql_checksum_sha256),
      checksum_sha256: toString(row.checksum_sha256),
    };
  });
}

export function createQualityWorkCenterAdapter(
  tenantId: string,
): ControlTowerAdapter {
  return {
    getOverview: async () => {
      throw new Error("Not supported in quality adapter");
    },

    getTrace: async (
      params: ControlTowerTraceParams,
    ): Promise<MesTraceResponse> => {
      const rows = await postCru(tenantId, "trace", {
        plant: params.plantId,
        work_center: params.workCenterCode,
        mitem_code: params.mitemCode,
        date_from: params.dateFrom,
        date_to: params.dateTo,
        mo_code: params.moCode,
        limit: 200,
        max_pages: 1,
      });

      const traceRows = buildQualityTraceRows(rows);

      return {
        domain: "mes",
        action: "trace",
        trace: {
          plantId: params.plantId,
          workCenterCode: params.workCenterCode,
          summary: `${traceRows.length} trace rows loaded from RAW_EVIDENCE TRACE_QUALITY_DETAIL`,
          rows: params.maskOperator
            ? traceRows.map((row) => ({
                ...row,
                personName: row.personName ? "Hidden" : "",
                personName_raw: "",
                personName_clean: "",
              }))
            : traceRows,
        },
      };
    },

    getQualityWorkCenters: async (params: {
      plant?: string;
      limit?: number;
    }): Promise<QualityWorkCenterResponse> => {
      const rows = await postCru(tenantId, "work_center", {
        plant: params?.plant,
        limit: params?.limit ?? 1000,
        sort_by: "risk",
      });

      return {
        domain: "quality_work_center",
        action: "quality_work_center",
        items: buildQualityWorkCenters(rows),
      };
    },
  };
}
