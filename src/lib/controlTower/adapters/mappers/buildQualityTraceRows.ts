import type { MesRawDetailRow } from "../../types";
import {
  buildRawEvidenceLineage,
  type CruRecord,
  toNumberValue,
  toStringValue,
} from "./rawEvidenceLineage";

export function buildQualityTraceRows(rows: CruRecord[]): MesRawDetailRow[] {
  return rows.map((row) => ({
    reportId: toStringValue(row.report_id),

    plantId: toStringValue(row.plant) || "UNKNOWN",
    plantName: toStringValue(row.plant_name),

    workCenterCode: toStringValue(row.work_center_code) || "UNKNOWN",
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
      toStringValue(row.process_name) || toStringValue(row.process_code),

    personCode: toStringValue(row.person_code),
    personName: toStringValue(row.person_name_clean || row.person_name_raw),
    personName_raw: toStringValue(row.person_name_raw),
    personName_clean: toStringValue(row.person_name_clean),

    okQty: toNumberValue(row.ok_qty),
    ngQty: toNumberValue(row.ng_qty),

    personHour: toNumberValue(row.person_hour),
    equipmentHour: toNumberValue(row.equipment_hour),

    reportBillNo: toStringValue(row.report_bill_no) || null,
    reportType: toStringValue(row.report_type),

    ...buildRawEvidenceLineage(row),

    status: toStringValue(row.report_status),
    reportStatus: toStringValue(row.report_status),
  }));
}
