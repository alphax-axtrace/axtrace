import type { MesRawDetailRow, MesTraceResponse } from "../../types";

function maskOperatorName(value: string | undefined): string {
  if (!value) return "-";
  return "Operator ****";
}

export function buildMesTrace(params: {
  rawRows: MesRawDetailRow[];
  plantId: string;
  workCenterCode: string;
  mitemCode?: string;

  // MVP2.1A — trace validation filters
  dateFrom?: string;
  dateTo?: string;
  moCode?: string;

  maskOperator: boolean;
}): MesTraceResponse {
  const rows = params.rawRows
    .filter((row) => row.plantId === params.plantId)
    .filter((row) => row.workCenterCode === params.workCenterCode)
    .filter((row) =>
      params.mitemCode ? row.mitemCode === params.mitemCode : true
    )
    .filter((row) =>
      params.moCode
        ? (row.moCode ?? "")
            .toLowerCase()
            .includes(params.moCode.toLowerCase())
        : true
    )
    .filter((row) =>
      params.dateFrom
        ? row.reportDate.slice(0, 10) >= params.dateFrom
        : true
    )
    .filter((row) =>
      params.dateTo
        ? row.reportDate.slice(0, 10) <= params.dateTo
        : true
    )
    .map((row) => ({
      ...row,
      personName: params.maskOperator
        ? maskOperatorName(row.personName)
        : row.personName,
    }))
    .sort((a, b) => b.reportDate.localeCompare(a.reportDate));

  const productText = params.mitemCode ? ` / ${params.mitemCode}` : "";

  return {
    domain: "mes",
    action: "trace",
    trace: {
      plantId: params.plantId,
      workCenterCode: params.workCenterCode,
      summary: `${params.plantId} / ${params.workCenterCode}${productText}`,
      rows,
    },
  };
}