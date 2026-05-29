import fs from "fs/promises";
import path from "path";
import type {
  MesRawDetailRow,
  MesReportLevelRow,
  MesWorkCenterSourceRow,
} from "../types";
import { buildMesOverview } from "../services/mes/buildMesOverview";
import { buildMesTrace } from "../services/mes/buildMesTrace";

type PlantContext = {
  plantId: string;
  plantName: string;
};

function plantFromFile(fileName: string): PlantContext {
  const upper = fileName.toUpperCase();

  if (upper.includes("_AO.")) {
    return {
      plantId: "AOT",
      plantName: "Tianjin",
    };
  }

  if (upper.includes("_ATS.")) {
    return {
      plantId: "ATS",
      plantName: "Suzhou",
    };
  }

  return {
    plantId: "UNKNOWN",
    plantName: "Unknown",
  };
}

function toStringValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function toNumberValue(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  return 0;
}

async function readJsonArrayFile<T>(fullPath: string): Promise<T[]> {
  const raw = await fs.readFile(fullPath, "utf-8");
  const parsed = JSON.parse(raw) as unknown;

  if (Array.isArray(parsed)) {
    return parsed as T[];
  }

  if (
    typeof parsed === "object" &&
    parsed !== null &&
    !Array.isArray(parsed)
  ) {
    const firstArray = Object.values(parsed).find((value) =>
      Array.isArray(value)
    );

    if (Array.isArray(firstArray)) {
      return firstArray as T[];
    }
  }

  throw new Error(`Invalid JSON snapshot format: ${fullPath}`);
}

function normalizeReportLevelRow(
  row: Record<string, unknown>,
  plant: PlantContext
): MesReportLevelRow {
  const plantIdFromRow = toStringValue(row.plantId || row.plant);
  const plantNameFromRow = toStringValue(row.plantName);

  return {
    reportId: toStringValue(row.reportId),
    plantId: plantIdFromRow || plant.plantId,
    plantName: plantNameFromRow || plant.plantName,
    workCenterCode: toStringValue(row.workCenterCode),
    workCenterName: toStringValue(row.workCenterName),
    reportDate: toStringValue(row.reportDate || row.latestReportTime),
    okQty: toNumberValue(row.okQty),
    ngQty: toNumberValue(row.ngQty),
  };
}

function normalizeRawDetailRow(
  row: Record<string, unknown>,
  plant: PlantContext
): MesRawDetailRow {
  const plantIdFromRow = toStringValue(row.plantId || row.plant);
  const plantNameFromRow = toStringValue(row.plantName);

  return {
    reportId: toStringValue(row.reportId),
    plantId: plantIdFromRow || plant.plantId,
    plantName: plantNameFromRow || plant.plantName,
    workCenterCode: toStringValue(row.workCenterCode),
    workCenterName: toStringValue(row.workCenterName),
    reportDate: toStringValue(row.reportDate || row.latestReportTime),

    moCode: toStringValue(row.moCode),
    mitemCode: toStringValue(row.mitemCode),
    mitemName: toStringValue(row.mitemName),

    processCode: toStringValue(row.processCode),
    processName: toStringValue(row.processName || row.processCode),

    personCode: toStringValue(row.personCode),
    personName: toStringValue(
      row.personName || row.personName_clean || row.personName_raw
    ),
    personName_raw: toStringValue(row.personName_raw),
    personName_clean: toStringValue(row.personName_clean),

    okQty: toNumberValue(row.okQty),
    ngQty: toNumberValue(row.ngQty),

    personHour: toNumberValue(row.personHour),
    equipmentHour: toNumberValue(row.equipmentHour),
    reportBillNo: toStringValue(row.reportBillNo) || null,
    reportType: toStringValue(row.reportType),

    status: toStringValue(row.status || row.reportStatus),
    reportStatus: toStringValue(row.reportStatus || row.status),
  };
}

function normalizeWorkCenterRow(
  row: Record<string, unknown>,
  plant: PlantContext
): MesWorkCenterSourceRow {
  const plantIdFromRow = toStringValue(row.plantId || row.plant);
  const plantNameFromRow = toStringValue(row.plantName);

  return {
    plantId: plantIdFromRow || plant.plantId,
    plantName: plantNameFromRow || plant.plantName,
    workCenterCode: toStringValue(row.workCenterCode),
    workCenterName: toStringValue(row.workCenterName),
    outputQty: toNumberValue(
      row.outputQty || row.totalOutputQty || row.totalQty
    ),
    ngQty: toNumberValue(row.ngQty),
    ngRatePct: toNumberValue(row.ngRatePct),
    latestReportTime: toStringValue(row.latestReportTime || row.reportDate),
  };
}

async function readJsonFilesByPrefix<T>(
  basePath: string,
  prefixes: string | string[],
  normalize: (row: Record<string, unknown>, plant: PlantContext) => T
): Promise<T[]> {
  const fullBasePath = path.join(process.cwd(), basePath);
  const files = await fs.readdir(fullBasePath);

  const prefixList = Array.isArray(prefixes) ? prefixes : [prefixes];

  const matchedFiles = files.filter((file) => {
    const upperFile = file.toUpperCase();

    return (
      file.toLowerCase().endsWith(".json") &&
      prefixList.some((prefix) => upperFile.startsWith(prefix.toUpperCase()))
    );
  });

  if (matchedFiles.length === 0) {
    throw new Error(
      `No JSON files found for prefix: ${prefixList.join(
        ", "
      )} in ${fullBasePath}. Existing files: ${files.join(", ")}`
    );
  }

  const chunks = await Promise.all(
    matchedFiles.map(async (file) => {
      const plant = plantFromFile(file);
      const rows = await readJsonArrayFile<Record<string, unknown>>(
        path.join(fullBasePath, file)
      );

      return rows.map((row) => normalize(row, plant));
    })
  );

  return chunks.flat();
}

export function createMesJsonSnapshotAdapter(snapshotPath: string) {
  return {
    async getOverview() {
      const [reportRows, rankingRows, rawRows] = await Promise.all([
        readJsonFilesByPrefix<MesReportLevelRow>(
          snapshotPath,
          "REPORT_LEVEL_",
          normalizeReportLevelRow
        ),
        readJsonFilesByPrefix<MesWorkCenterSourceRow>(
          snapshotPath,
          [
            "HIGH_NG_WORK_CENTER_",
            "HIGH_NG_WORKCENTRE_",
            "HIGH_NG_WORK_CENTER",
            "HIGH_NG_WORKCENTRE",
          ],
          normalizeWorkCenterRow
        ),
        readJsonFilesByPrefix<MesRawDetailRow>(
          snapshotPath,
          "RAW_DETAILS_",
          normalizeRawDetailRow
        ),
      ]);

      return buildMesOverview({
        reportRows,
        rankingRows,
        rawRows,
      });
    },

async getTrace(params: {
  plantId: string;
  workCenterCode: string;
  mitemCode?: string;

  // MVP2.1A
  dateFrom?: string;
  dateTo?: string;
  moCode?: string;

  maskOperator: boolean;
}) {
  const rawRows = await readJsonFilesByPrefix<MesRawDetailRow>(
    snapshotPath,
    "RAW_DETAILS_",
    normalizeRawDetailRow
  );

  return buildMesTrace({
    rawRows,
    plantId: params.plantId,
    workCenterCode: params.workCenterCode,
    mitemCode: params.mitemCode,

    // MVP2.1A
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    moCode: params.moCode,

    maskOperator: params.maskOperator,
  });
},
  };
}