export type CruRecord = Record<string, unknown>;

export type RawEvidenceLineage = {
  source?: string;
  sourceType?: string;

  sourceFile?: string;
  sourceRowIndex?: number;

  jobId?: string;
  lastIngestedAt?: string;

  rawEvidenceSk?: string;
  sqlDefinitionSk?: string;
  sqlChecksumSha256?: string;
  checksumSha256?: string;
};

export function toStringValue(value: unknown): string {
  if (typeof value === "string") return value;

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return "";
}

export function toNumberValue(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

export function buildRawEvidenceLineage(row: CruRecord): RawEvidenceLineage {
  return {
    source: toStringValue(row.source),
    sourceType: toStringValue(row.source_type),

    sourceFile: toStringValue(row.source_file),
    sourceRowIndex: toNumberValue(row.source_row_index),

    jobId: toStringValue(row.job_id),
    lastIngestedAt: toStringValue(row.last_ingested_at),

    rawEvidenceSk: toStringValue(row.raw_evidence_sk),
    sqlDefinitionSk: toStringValue(row.sql_definition_sk),
    sqlChecksumSha256: toStringValue(row.sql_checksum_sha256),
    checksumSha256: toStringValue(row.checksum_sha256),
  };
}
