import type { TraceyReport } from "../types";

type UnknownRecord = Record<string, unknown>;

function isObject(v: unknown): v is UnknownRecord {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function hasStringProp(obj: UnknownRecord, key: string): obj is UnknownRecord {
  return typeof obj[key] === "string";
}

function hasArrayProp(obj: UnknownRecord, key: string): obj is UnknownRecord {
  return Array.isArray(obj[key]);
}

/**
 * Backward-compatible parser:
 * - Accepts JSON that either IS TraceyReport
 * - Or wrapped like { tracey_report: TraceyReport }
 * - Returns null if structure doesn't match
 */
export function tryParseTraceyReport(raw: string): TraceyReport | null {
  if (!raw) return null;

  const trimmed = raw.trim();

  const cleaned = trimmed
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();

  if (!(cleaned.startsWith("{") && cleaned.endsWith("}"))) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }

  if (!isObject(parsed)) return null;

  const candidateRaw = isObject(parsed) && isObject(parsed["tracey_report"])
    ? parsed["tracey_report"]
    : parsed;

  if (!isObject(candidateRaw)) return null;

  // Minimal structural validation
  const header = candidateRaw["header"];
  const decisionBrief = candidateRaw["decisionBrief"];
  const analysis = candidateRaw["analysis"];
  const evidence = candidateRaw["evidence"];

  if (!isObject(header) || !hasStringProp(header, "query")) return null;
  if (!isObject(decisionBrief) || !hasStringProp(decisionBrief, "keyDetermination")) return null;
  if (!isObject(analysis) || !hasArrayProp(analysis, "governanceAndCompliance")) return null;
  if (!isObject(evidence) || !hasArrayProp(evidence, "items")) return null;

  return candidateRaw as TraceyReport;
}
