export type TraceyStatus = "READY" | "RUNNING" | "COMPLETED" | "FAILED";

export type EvidenceStatus = "Verified" | "Partial" | "Unverified";

export type EvidenceItem = {
  id: string;
  title: string;
  domain?: string;
  status: EvidenceStatus;
  url: string;
};

/* =========================================================
   TRACEY Confidence & Governance Index (TCGI™)
   ========================================================= */

export type TCGIConfidenceLabel = "Low" | "Moderate" | "High";

export type TCGIBreakdown = {
  evidenceCoverage: number;      // 0–1
  citationQuality: number;       // 0–1
  logicalConsistency: number;    // 0–1
  policyAlignment: number;       // 0–1
};

/* =========================================================
   TRACEY REPORT
   ========================================================= */

export type TraceyReport = {
  header: {
    title?: string;
    subtitle?: string;
    status: TraceyStatus;

    // Raw user input
    userPrompt: string;

    // Optional normalized query
    query?: string;

    modeLabel?: string;
    generatedAt?: string;
    latencyMs?: number;

    // Quick summary confidence
    confidence?: number;          // legacy display score
    evidenceCount?: number;
  };

  decisionBrief: {
    decisionContext: string;
    keyDetermination: string;
    riskWithoutTraceability: {
      level: "Low" | "Medium" | "High";
      note: string;
    };
    recommendedAction: string;
  };

  analysis: {
    governanceAndCompliance: string[];
    riskExposure: string[];
    commercialAdvantage: string[];
  };

  evidence: {
    items: EvidenceItem[];
  };

  /* =========================================================
     CONFIDENCE MODEL (TCGI™ Core)
     ========================================================= */

  confidenceModel?: {
    /**
     * Final TRACEY Confidence & Governance Index (0–100)
     */
    tcgiScore: number;

    /**
     * Human-readable confidence level
     */
    confidenceLabel: TCGIConfidenceLabel;

    /**
     * Optional sub-score breakdown
     */
    breakdown?: TCGIBreakdown;

    /**
     * Governance diagnostics
     */
    contradictions?: number;

    /**
     * Backward compatibility (optional)
     */
    score?: number;               // legacy alias
    evidenceDepth?: "Low" | "Moderate" | "High";
    sourceConsistency?: string;
  };

  /* =========================================================
     AUDIT & TRACE METADATA
     ========================================================= */

  audit?: {
    engine?: string;
    traceMode?: string;
    executionTimestamp?: string;
    decisionHash?: string;
    evidenceNodesQueried?: number;
  };
};
