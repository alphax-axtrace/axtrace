import type { FinanceReport } from "../types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function safeJsonParse(s: string): unknown | null {
  try {
    return JSON.parse(s) as unknown;
  } catch {
    return null;
  }
}

function extractLikelyJsonBlock(raw: string): string | null {
  if (!raw) return null;

  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;

  const fence = raw.match(/```json([\s\S]*?)```/i);
  if (fence?.[1]) return fence[1].trim();

  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first >= 0 && last > first) return raw.slice(first, last + 1).trim();

  return null;
}

function unwrapFinancePayload(x: unknown): unknown {
  // Accept root FINANCE_REPORT, or wrappers: {text: ...} / {output_json: ...}
  if (!isRecord(x)) return x;

  const maybeText = x["text"];
  const maybeOutput = x["output_json"];

  // If wrapper contains a stringified JSON, parse it
  if (typeof maybeText === "string") {
    const inner = safeJsonParse(maybeText);
    return inner ?? x;
  }
  if (typeof maybeOutput === "string") {
    const inner = safeJsonParse(maybeOutput);
    return inner ?? x;
  }

  // If wrapper contains object
  if (maybeText != null) return maybeText;
  if (maybeOutput != null) return maybeOutput;

  return x;
}

/** Strict type guard (no `any`) */
function isFinanceReport(x: unknown): x is FinanceReport {
  if (!isRecord(x)) return false;

  if (x["kind"] !== "FINANCE_REPORT") return false;
  if (x["version"] !== "1.0") return false;

  const fgi = x["fgi"];
  if (!isRecord(fgi)) return false;

  if (typeof fgi["score"] !== "number") return false;
  if (typeof fgi["level"] !== "string") return false;

  return true;
}

export function tryParseFinanceReport(lastAnswer: string): FinanceReport | null {
  const jsonText = extractLikelyJsonBlock(lastAnswer);
  if (!jsonText) return null;

  const parsed = safeJsonParse(jsonText);
  if (!parsed) return null;

  const unwrapped = unwrapFinancePayload(parsed);

  if (isFinanceReport(unwrapped)) return unwrapped;

  return null;
}