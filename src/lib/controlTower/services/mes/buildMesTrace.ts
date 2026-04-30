import type {
  MesRawDetailRow,
  MesTraceResponse,
  MesTraceResult,
} from "../../types";

function traceKey(plantId: string, workCenterCode: string): string {
  return `${plantId}__${workCenterCode}`;
}

function buildTraceIndex(
  rows: MesRawDetailRow[]
): Record<string, MesRawDetailRow[]> {
  return rows.reduce<Record<string, MesRawDetailRow[]>>((acc, row) => {
    const key = traceKey(row.plantId, row.workCenterCode);
    acc[key] = acc[key] ?? [];
    acc[key].push(row);
    return acc;
  }, {});
}

function buildSummary(rows: MesRawDetailRow[]): string {
  if (rows.length === 0) return "No trace rows found for selected work center.";

  const totalNg = rows.reduce((sum, row) => sum + row.ngQty, 0);
  const processes = new Set(rows.map((row) => row.processName).filter(Boolean));

  return `${rows.length} reports found across ${processes.size} processes with total NG ${totalNg}.`;
}

export function buildMesTrace(params: {
  rawRows: MesRawDetailRow[];
  plantId: string;
  workCenterCode: string;
  maskOperator: boolean;
}): MesTraceResponse {
  const index = buildTraceIndex(params.rawRows);
  const rows = index[traceKey(params.plantId, params.workCenterCode)] ?? [];

  const maskedRows = rows.map((row) => ({
    ...row,
    personName: params.maskOperator
      ? row.personName
        ? `${row.personName.slice(0, 1)}***`
        : ""
      : row.personName,
  }));

  const trace: MesTraceResult = {
    plantId: params.plantId,
    workCenterCode: params.workCenterCode,
    summary: buildSummary(maskedRows),
    rows: maskedRows,
  };

  return {
    domain: "mes",
    action: "trace",
    trace,
  };
}