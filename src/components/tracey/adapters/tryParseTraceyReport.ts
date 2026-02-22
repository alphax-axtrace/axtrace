import type { EvidenceItem, EvidenceStatus, TraceyReport } from "../types";

type UnknownRecord = Record<string, unknown>;

function isObject(v: unknown): v is UnknownRecord {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function hasStringProp(obj: UnknownRecord, key: string): boolean {
  return typeof obj[key] === "string";
}

function hasArrayProp(obj: UnknownRecord, key: string): boolean {
  return Array.isArray(obj[key]);
}

/* =========================================================
   Narrative Evidence Extraction ("Source: ...")
   ========================================================= */

function getDomain(url: string): string | undefined {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}

function extractUrls(s: string): string[] {
  const re = /https?:\/\/[^\s)]+/gi;
  const matches = s.match(re) ?? [];
  return matches.map((u) => u.replace(/[.,;!]+$/g, "")).filter(Boolean);
}

function makeId(prefix: string, i: number, url: string) {
  const safe = url.replace(/[^a-z0-9]/gi, "").slice(0, 24);
  return `${prefix}-${i}-${safe || "src"}`;
}

/**
 * You said URLs are valid (manually checked).
 * We mark as Partial by default; reserve Verified for automated checks later.
 */
function deriveEvidenceStatus(_domain?: string): EvidenceStatus {
  return "Partial";
}

function extractEvidenceItemsFromNarrative(raw: string): EvidenceItem[] {
  if (!raw) return [];

  const blocks = raw
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/g)
    .map((b) => b.trim())
    .filter(Boolean);

  const out: EvidenceItem[] = [];

  for (const block of blocks) {
    const idx = block.toLowerCase().indexOf("source:");
    if (idx < 0) continue;

    const claim = block.slice(0, idx).trim();
    const after = block.slice(idx);

    const urls = extractUrls(after);
    if (!urls.length) continue;

    for (const url of urls) {
      const domain = getDomain(url);
      const status = deriveEvidenceStatus(domain);

      let title =
        claim && claim.length
          ? claim.replace(/\s+/g, " ").trim()
          : domain
          ? `Source: ${domain}`
          : "Source";

      if (title.length > 78) title = title.slice(0, 77) + "…";

      out.push({
        id: makeId("ev", out.length + 1, url),
        title,
        domain,
        status,
        url,
      });
    }
  }

  // de-dupe by url
  const seen = new Set<string>();
  return out.filter((it) => {
    if (seen.has(it.url)) return false;
    seen.add(it.url);
    return true;
  });
}

/* =========================================================
   JSON Parse + Validation
   ========================================================= */

function cleanCodeFence(s: string) {
  return s
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
}

function validateTraceyReport(candidateRaw: UnknownRecord): candidateRaw is TraceyReport {
  const header = candidateRaw["header"];
  const decisionBrief = candidateRaw["decisionBrief"];
  const analysis = candidateRaw["analysis"];
  const evidence = candidateRaw["evidence"];

  // Your type requires header.status + header.userPrompt
  if (!isObject(header)) return false;
  if (!hasStringProp(header, "status")) return false;
  if (!hasStringProp(header, "userPrompt")) return false;

  // decisionBrief requires keyDetermination
  if (!isObject(decisionBrief)) return false;
  if (!hasStringProp(decisionBrief, "keyDetermination")) return false;

  // analysis requires governanceAndCompliance array (others are required by your type too,
  // but we validate minimally here to keep backward compatibility)
  if (!isObject(analysis) || !hasArrayProp(analysis, "governanceAndCompliance")) return false;

  if (!isObject(evidence) || !hasArrayProp(evidence, "items")) return false;

  return true;
}

/**
 * Backward-compatible parser:
 * - Accepts JSON that either IS TraceyReport
 * - Or wrapped like { tracey_report: TraceyReport }
 * - If raw is narrative (not JSON), build a minimal TraceyReport with:
 *   - FULL keyDetermination (no truncation)
 *   - evidence.items parsed from "Source:" lines
 */
export function tryParseTraceyReport(raw: string): TraceyReport | null {
  if (!raw) return null;

  const cleaned = cleanCodeFence(raw);

  // 1) JSON mode (same as before)
  if (cleaned.startsWith("{") && cleaned.endsWith("}")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = null;
    }

    if (isObject(parsed)) {
      const candidateRaw = isObject(parsed["tracey_report"])
        ? (parsed["tracey_report"] as UnknownRecord)
        : parsed;

      if (isObject(candidateRaw) && validateTraceyReport(candidateRaw)) {
        return candidateRaw as TraceyReport;
      }
    }
  }

  // 2) Narrative mode (NOT JSON): build minimal report (FULL text preserved)
  if (!cleaned.trim()) return null;

  const evidenceItems = extractEvidenceItemsFromNarrative(cleaned);

  const minimal: TraceyReport = {
    header: {
      status: "COMPLETED",
      userPrompt: cleaned, // ✅ FULL TEXT (no slice)
      query: undefined,
      title: "Tracey Output (Narrative)",
      evidenceCount: evidenceItems.length,
    },

    decisionBrief: {
      decisionContext: "",
      keyDetermination: cleaned, // ✅ FULL TEXT (no slice)
      riskWithoutTraceability: {
        level: "High",
        note: "Narrative output detected (non-JSON).",
      },
      recommendedAction: "",
    },

    analysis: {
      governanceAndCompliance: [],
      riskExposure: [],
      commercialAdvantage: [],
    },

    evidence: {
      items: evidenceItems,
    },
  };

  return minimal;
}