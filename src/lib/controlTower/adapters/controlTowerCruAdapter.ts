import type {
  MesKpis,
  MesOverviewResponse,
  MesRawDetailRow,
  MesRiskLevel,
  MesTraceResponse,
  MesWorkCenterRow,
} from "../types";
import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

type CruEnvelope = {
  ok: boolean;
  request_id?: string;
  data?: CruInnerResponse;
  error?: string | {
    code?: string;
    message?: string;
  };
  message?: string;
  code?: string;
  status?: number;
};

type CruInnerResponse = {
  ok: boolean;
  entity: string;
  action: string;
  data?: {
    items?: unknown;
    next_cursor?: unknown;
    count?: number;
    grouped_by?: string;
    mode?: string;
  };
  error?: {
    code?: string;
    message?: string;
  };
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

function getErrorMessage(payload: CruEnvelope): string {
  if (typeof payload.error === "string") {
    return payload.error;
  }

  return (
    payload.error?.message ||
    payload.data?.error?.message ||
    payload.message ||
    payload.code ||
    `control_tower_cru_failed_status_${payload.status || "unknown"}`
  );
}

function flattenCruItems(items: unknown): CruRecord[] {
  if (Array.isArray(items)) {
    return items.filter(
      (item): item is CruRecord =>
        typeof item === "object" &&
        item !== null &&
        !Array.isArray(item)
    );
  }

  if (
    typeof items === "object" &&
    items !== null &&
    !Array.isArray(items)
  ) {
    return Object.values(items).flatMap((value) => {
      if (!Array.isArray(value)) return [];

      return value.filter(
        (item): item is CruRecord =>
          typeof item === "object" &&
          item !== null &&
          !Array.isArray(item)
      );
    });
  }

  return [];
}

function riskFromNgRate(ngRatePct: number): MesRiskLevel {
  if (ngRatePct >= 5) return "high";
  if (ngRatePct >= 1) return "medium";
  return "low";
}

function buildKpis(rows: CruRecord[]): MesKpis {
  const plants = new Set<string>();
  let okQty = 0;
  let ngQty = 0;
  let latestReportTime = "";

  for (const row of rows) {
    const plantId = toStringValue(row.plant);
    if (plantId) plants.add(plantId);

    okQty += toNumberValue(row.ok_qty);
    ngQty += toNumberValue(row.ng_qty);

    const reportTime =
      toStringValue(row.report_date) ||
      toStringValue(row.updated_at) ||
      toStringValue(row.created_at);

    if (reportTime > latestReportTime) {
      latestReportTime = reportTime;
    }
  }

  const outputQty = okQty + ngQty;

  return {
    activePlants: plants.size,
    reportCount: rows.length,
    outputQty,
    okQty,
    ngQty,
    qualityRatePct:
      outputQty > 0 ? (okQty / outputQty) * 100 : 0,
    latestReportTime,
  };
}

function buildKpisByPlant(rows: CruRecord[]): Record<string, MesKpis> {
  const grouped = new Map<string, CruRecord[]>();

  for (const row of rows) {
    const plantId = toStringValue(row.plant) || "UNKNOWN";
    grouped.set(plantId, [...(grouped.get(plantId) ?? []), row]);
  }

  return Object.fromEntries(
    Array.from(grouped.entries()).map(([plantId, plantRows]) => [
      plantId,
      buildKpis(plantRows),
    ])
  );
}

function buildWorkCenters(rows: CruRecord[]): MesWorkCenterRow[] {
  const grouped = new Map<string, CruRecord[]>();

  for (const row of rows) {
    const plantId = toStringValue(row.plant) || "UNKNOWN";
    const workCenterCode =
      toStringValue(row.work_center_code) || "UNKNOWN";
    const key = `${plantId}|||${workCenterCode}`;

    grouped.set(key, [...(grouped.get(key) ?? []), row]);
  }

  return Array.from(grouped.values()).map((groupRows) => {
    const first = groupRows[0] ?? {};
    const plantId = toStringValue(first.plant) || "UNKNOWN";
    const plantName = toStringValue(first.plant_name);
    const workCenterCode =
      toStringValue(first.work_center_code) || "UNKNOWN";
    const workCenterName =
      toStringValue(first.work_center_name) || workCenterCode;

    let okQty = 0;
    let ngQty = 0;
    let latestReportTime = "";

    for (const row of groupRows) {
      okQty += toNumberValue(row.ok_qty);
      ngQty += toNumberValue(row.ng_qty);

      const reportTime =
        toStringValue(row.report_date) ||
        toStringValue(row.updated_at) ||
        toStringValue(row.created_at);

      if (reportTime > latestReportTime) {
        latestReportTime = reportTime;
      }
    }

    const outputQty = okQty + ngQty;
    const ngRatePct =
      outputQty > 0 ? (ngQty / outputQty) * 100 : 0;

    return {
      plantId,
      plantName,
      workCenterCode,
      workCenterName,
      outputQty,
      ngQty,
      ngRatePct,
      latestReportTime,
      risk: riskFromNgRate(ngRatePct),
      products: [],
    };
  });
}

function buildTraceRows(rows: CruRecord[]): MesRawDetailRow[] {
  return rows.map((row) => ({
    reportId: toStringValue(row.report_id),
    plantId: toStringValue(row.plant) || "UNKNOWN",
    plantName: toStringValue(row.plant_name),
    workCenterCode:
      toStringValue(row.work_center_code) || "UNKNOWN",
    workCenterName: toStringValue(row.work_center_name),
    reportDate:
      toStringValue(row.report_date) ||
      toStringValue(row.updated_at) ||
      toStringValue(row.created_at),

    moCode: toStringValue(row.mo_code),
    mitemCode: toStringValue(row.mitem_code),
    mitemName: toStringValue(row.mitem_name),

    processCode: toStringValue(row.process_code),
    processName:
      toStringValue(row.process_name) ||
      toStringValue(row.process_code),

    personCode: toStringValue(row.person_code),
    personName: toStringValue(
      row.person_name_clean || row.person_name_raw
    ),
    personName_raw: toStringValue(row.person_name_raw),
    personName_clean: toStringValue(row.person_name_clean),

    okQty: toNumberValue(row.ok_qty),
    ngQty: toNumberValue(row.ng_qty),

    personHour: toNumberValue(row.person_hour),
    equipmentHour: toNumberValue(row.equipment_hour),
    reportBillNo: toStringValue(row.report_bill_no) || null,
    reportType: toStringValue(row.report_type),

    status: toStringValue(row.report_status),
    reportStatus: toStringValue(row.report_status),
  }));
}

async function postCru(
  tenantId: string,
  entity: "work_center" | "trace",
  payload: Record<string, unknown>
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

  const envelope = result as unknown as CruEnvelope;

  if (!envelope.ok) {
    throw new Error(getErrorMessage(envelope));
  }

  if (!envelope.data?.ok) {
    throw new Error(getErrorMessage(envelope));
  }

  return flattenCruItems(envelope.data.data?.items);
}

export function createControlTowerCruAdapter(tenantId: string) {
  return {
    async getOverview(): Promise<MesOverviewResponse> {
const rows = await postCru(tenantId, "work_center", {
  limit: 200,
  max_pages: 1,
});

      const kpis = buildKpis(rows);

      return {
        domain: "mes",
        action: "overview",
        freshness: {
          latestReportTime: kpis.latestReportTime,
          reportCount: rows.length,
          source: "control_tower_cru",
          lastRefreshed: new Date().toISOString(),
        },
        kpis,
        kpisByPlant: buildKpisByPlant(rows),
        actions: [],
        workCenters: buildWorkCenters(rows),
      };
    },

    async getTrace(params: {
      plantId: string;
      workCenterCode: string;
      mitemCode?: string;
      dateFrom?: string;
      dateTo?: string;
      moCode?: string;
      maskOperator: boolean;
    }): Promise<MesTraceResponse> {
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

      const traceRows = buildTraceRows(rows);

      return {
        domain: "mes",
        action: "trace",
        trace: {
          plantId: params.plantId,
          workCenterCode: params.workCenterCode,
          summary: `${traceRows.length} trace rows loaded from CRU`,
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
  };
}