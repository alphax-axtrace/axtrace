// src/components/hr/adapters/tryParseHrReport.ts

import type {
  HrReport,
  HrEntitlement,
  HrRisk,
  HrReference,
  HrAudience,
} from "../types";

/* =========================================================
   Helpers
   ========================================================= */

function clamp01to100(n: unknown): number | undefined {
  const x = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(x)) return undefined;
  return Math.max(0, Math.min(100, x));
}

function asString(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function pickTextPayload(obj: Record<string, unknown>): string | undefined {
  return (
    asString(obj.text) ??
    asString(obj.result) ??
    asString(obj.content)
  );
}

function parseAudience(v: unknown): HrAudience | undefined {
  if (v === "hr" || v === "employee" || v === "manager" || v === "legal" || v === "general") {
    return v;
  }
  return undefined;
}

/* =========================================================
   Normalizers
   ========================================================= */

function normalizeEntitlements(v: unknown): HrEntitlement[] | undefined {
  if (!Array.isArray(v)) return undefined;

  const items: HrEntitlement[] = [];

  for (const item of v) {
    if (!isObject(item)) continue;

    const name = asString(item.name) ?? asString(item.title);
    if (!name) continue;

    items.push({
      name,
      rule: asString(item.rule),
      eligibility: asString(item.eligibility),
      calculation: asString(item.calculation),
      caveats: asString(item.caveats),
    });
  }

  return items.length > 0 ? items : undefined;
}

function normalizeRisks(v: unknown): HrRisk[] | undefined {
  if (!Array.isArray(v)) return undefined;

  const items: HrRisk[] = [];

  for (const item of v) {
    if (!isObject(item)) continue;

    const title = asString(item.title) ?? asString(item.name);
    if (!title) continue;

    const levelRaw = asString(item.level)?.toLowerCase();
    const level: HrRisk["level"] =
      levelRaw === "high" || levelRaw === "medium" || levelRaw === "low"
        ? levelRaw
        : "low";

    items.push({
      level,
      title,
      detail: asString(item.detail) ?? asString(item.description),
      mitigation: asString(item.mitigation),
    });
  }

  return items.length > 0 ? items : undefined;
}

function normalizeReferences(v: unknown): HrReference[] | undefined {
  if (!Array.isArray(v)) return undefined;

  const items: HrReference[] = [];

  for (const item of v) {
    if (!isObject(item)) continue;

    const title = asString(item.title) ?? asString(item.name);
    const url = asString(item.url) ?? asString(item.link);

    if (!title && !url) continue;

    items.push({
      title,
      url,
      source: asString(item.source),
      note: asString(item.note),
    });
  }

  return items.length > 0 ? items : undefined;
}

/* =========================================================
   Main Parser
   ========================================================= */

export function tryParseHrReport(lastAnswer: string): HrReport | null {
  const input = (lastAnswer ?? "").trim();
  if (!input) return null;

  // Attempt JSON parse
  if (input.startsWith("{") || input.startsWith("[")) {
    try {
      const parsedUnknown: unknown = JSON.parse(input);

      if (Array.isArray(parsedUnknown)) {
        return { policySummary: input, rawText: input };
      }

      if (!isObject(parsedUnknown)) {
        return { policySummary: input, rawText: input };
      }

      const parsed = parsedUnknown;

      const textPayload = pickTextPayload(parsed);

      const report: HrReport = {
        audience: parseAudience(parsed.audience),
        confidence: clamp01to100(
          parsed.confidence ?? parsed.tgci ?? parsed.score
        ),
        statusLabel:
          asString(parsed.statusLabel) ?? asString(parsed.status),

        executiveSummary:
          asString(parsed.executiveSummary) ??
          asString(parsed.summary),

        policySummary:
          asString(parsed.policySummary) ?? textPayload,

        entitlements: normalizeEntitlements(parsed.entitlements),

        actionItems: Array.isArray(parsed.actionItems)
          ? parsed.actionItems.filter(
              (x): x is string => typeof x === "string"
            )
          : undefined,

        risks: normalizeRisks(parsed.risks),

        references: normalizeReferences(parsed.references),

        rawText: textPayload,
      };

      if (
        report.executiveSummary ||
        report.policySummary ||
        report.entitlements?.length ||
        report.actionItems?.length ||
        report.risks?.length ||
        report.references?.length
      ) {
        return report;
      }

      return {
        policySummary: textPayload ?? input,
        rawText: textPayload ?? input,
      };
    } catch {
      // fallthrough to markdown mode
    }
  }

  // Plain markdown fallback
  return {
    policySummary: input,
    rawText: input,
  };
}