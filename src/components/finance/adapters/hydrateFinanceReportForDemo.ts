import type { FinanceReport } from "../types";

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

/** Type guard — fully typed, no `any` */
function isFinanceReport(x: unknown): x is FinanceReport {
  if (typeof x !== "object" || x === null) return false;

  const obj = x as Record<string, unknown>;

  if (obj.kind !== "FINANCE_REPORT") return false;
  if (obj.version !== "1.0") return false;

  if (typeof obj.fgi !== "object" || obj.fgi === null) return false;

  const fgi = obj.fgi as Record<string, unknown>;

  if (typeof fgi.score !== "number") return false;
  if (typeof fgi.level !== "string") return false;

  return true;
}

export function tryParseFinanceReport(
  lastAnswer: string
): FinanceReport | null {
  const jsonText = extractLikelyJsonBlock(lastAnswer);
  if (!jsonText) return null;

  const parsed = safeJsonParse(jsonText);
  if (!parsed) return null;

  if (isFinanceReport(parsed)) return parsed;

  // Backward compatible coercion
  if (
    typeof parsed === "object" &&
    parsed !== null &&
    "fgi" in parsed
  ) {
    const obj = parsed as Record<string, unknown>;
    const fgi = obj.fgi as Record<string, unknown> | undefined;

    if (
      fgi &&
      typeof fgi.score === "number" &&
      typeof fgi.level === "string"
    ) {
      return {
        kind: "FINANCE_REPORT",
        version: "1.0",
        ...obj,
      } as FinanceReport;
    }
  }

  return null;
}