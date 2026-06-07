import type {
  MesKpis,
  MesOverviewResponse,
  MesProductRow,
  MesRawDetailRow,
  MesRiskLevel,
  MesTraceResponse,
  MesWorkCenterRow,
} from "../types";
import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

type ControlTowerCruEntity =
  | "quality_overview"
  | "work_center"
  | "trace";

type CruEnvelope = {
  ok: boolean;
  request_id?: string;
  data?: CruInnerResponse;
  error?:
    | string
    | {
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

function buildProducts(
  products: unknown
): MesProductRow[] {
  if (!Array.isArray(products)) {
    return [];
  }

  return products.map((product) => {
    const row =
      typeof product === "object" &&
      product !== null
        ? (product as Record<string, unknown>)
        : {};

    return {
      plantId: toStringValue(row.plant),
      plantName: "",
      workCenterCode: toStringValue(
        row.workCenterCode
      ),
      workCenterName: "",
      mitemCode: toStringValue(row.mitemCode),
      mitemName: toStringValue(row.mitemName),
      outputQty: toNumberValue(row.outputQty),
      okQty: toNumberValue(row.okQty),
      ngQty: toNumberValue(row.ngQty),
      ngRatePct: toNumberValue(row.ngRatePct),
      poCount: toNumberValue(row.poCount),
      moList: Array.isArray(row.moList)
        ? row.moList.filter(
            (value): value is string =>
              typeof value === "string"
          )
        : [],
      latestReportTime: toStringValue(
        row.latestReportTime
      ),
    };
  });
}

function buildKpisFromOverviewRows(
  overviewRows: CruRecord[]
): MesKpis {
  const plantRows = overviewRows.filter((row) =>
    toStringValue(row.sk).startsWith(
      "QUALITY_OVERVIEW#PLANT#"
    )
  );

  let activePlants = 0;
  let reportCount = 0;
  let outputQty = 0;
  let okQty = 0;
  let ngQty = 0;
  let latestReportTime = "";

  for (const row of plantRows) {
    activePlants += 1;
    reportCount += toNumberValue(row.report_count);
    outputQty += toNumberValue(row.output_qty);
    okQty += toNumberValue(row.ok_qty);
    ngQty += toNumberValue(row.ng_qty);

    const reportTime = toStringValue(
      row.latest_report_time
    );

    if (reportTime > latestReportTime) {
      latestReportTime = reportTime;
    }
  }

  const qualityRatePct =
    outputQty > 0 ? (okQty / outputQty) * 100 : 0;

  return {
    activePlants,
    reportCount,
    outputQty,
    okQty,
    ngQty,
    qualityRatePct,
    latestReportTime,
  };
}

function buildKpisByPlantFromWorkCenters(
  rows: CruRecord[]
): Record<string, MesKpis> {
  const grouped = new Map<string, CruRecord[]>();

  for (const row of rows) {
    const plantId = toStringValue(row.plant) || "UNKNOWN";
    grouped.set(plantId, [...(grouped.get(plantId) ?? []), row]);
  }

  return Object.fromEntries(
    Array.from(grouped.entries()).map(([plantId, plantRows]) => {
      let reportCount = 0;
      let outputQty = 0;
      let okQty = 0;
      let ngQty = 0;
      let latestReportTime = "";

      for (const row of plantRows) {
        reportCount += toNumberValue(row.report_count);
        outputQty += toNumberValue(row.total_output_qty);
        okQty += toNumberValue(row.ok_qty);
        ngQty += toNumberValue(row.ng_qty);

        const reportTime = toStringValue(
          row.latest_report_time
        );

        if (reportTime > latestReportTime) {
          latestReportTime = reportTime;
        }
      }

      const qualityRatePct =
        outputQty > 0 ? (okQty / outputQty) * 100 : 0;

      return [
        plantId,
        {
          activePlants: 1,
          reportCount,
          outputQty,
          okQty,
          ngQty,
          qualityRatePct,
          latestReportTime,
        },
      ];
    })
  );
}

function buildWorkCenters(
  rows: CruRecord[]
): MesWorkCenterRow[] {
  return rows.map((row) => {
    const plantId = toStringValue(row.plant) || "UNKNOWN";
    const workCenterCode =
      toStringValue(row.work_center_code) || "UNKNOWN";

    const outputQty = toNumberValue(
      row.total_output_qty
    );

    const ngQty = toNumberValue(row.ng_qty);

    const ngRatePct = toNumberValue(
      row.ng_rate_pct
    );

return {
  plantId,
  plantName: toStringValue(row.plant_name),

  workCenterCode,
  workCenterName:
    toStringValue(row.work_center_name) ||
    workCenterCode,

  outputQty,
  ngQty,
  ngRatePct,

  latestReportTime: toStringValue(
    row.latest_report_time
  ),

  risk: riskFromNgRate(ngRatePct),

  products: buildProducts(row.products),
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
    reportBillNo:
      toStringValue(row.report_bill_no) || null,
    reportType: toStringValue(row.report_type),

    status: toStringValue(row.report_status),
    reportStatus: toStringValue(row.report_status),
  }));
}

async function postCru(
  tenantId: string,
  entity: ControlTowerCruEntity,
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

export function createControlTowerCruAdapter(
  tenantId: string
) {
  return {
    async getOverview(): Promise<MesOverviewResponse> {
      const overviewRows = await postCru(
        tenantId,
        "quality_overview",
        {
          limit: 10,
        }
      );

      const workCenterRows = await postCru(
        tenantId,
        "work_center",
        {
          limit: 1000,
          sort_by: "risk",
        }
      );

const kpis = buildKpisFromOverviewRows(
  overviewRows
);

      return {
        domain: "mes",
        action: "overview",
        freshness: {
          latestReportTime: kpis.latestReportTime,
          reportCount: kpis.reportCount,
          source: "control_tower_cru",
          lastRefreshed: new Date().toISOString(),
        },
        kpis,
        kpisByPlant:
          buildKpisByPlantFromWorkCenters(
            workCenterRows
          ),
        actions: [],
        workCenters: buildWorkCenters(
          workCenterRows
        ),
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
let rows = await postCru(tenantId, "trace", {
  plant: params.plantId,
  work_center: params.workCenterCode,
  mitem_code: params.mitemCode,
  date_from: params.dateFrom,
  date_to: params.dateTo,
  mo_code: params.moCode,
  limit: 200,
  max_pages: 1,
});

let usedFallback = false;

if (rows.length === 0) {
  rows = await postCru(tenantId, "trace", {
    plant: params.plantId,
    mitem_code: params.mitemCode,
    date_from: params.dateFrom,
    date_to: params.dateTo,
    mo_code: params.moCode,
    limit: 200,
    max_pages: 1,
  });

  usedFallback = true;
}

const traceRows = buildTraceRows(rows);

      return {
        domain: "mes",
        action: "trace",
        trace: {
          plantId: params.plantId,
          workCenterCode: params.workCenterCode,
summary: usedFallback
  ? `No direct trace found for ${params.workCenterCode}. Showing latest ${params.plantId} trace evidence.`
  : `${traceRows.length} trace rows loaded from CRU`,
          rows: params.maskOperator
            ? traceRows.map((row) => ({
                ...row,
                personName: row.personName
                  ? "Hidden"
                  : "",
                personName_raw: "",
                personName_clean: "",
              }))
            : traceRows,
        },
      };
    },
  };
}