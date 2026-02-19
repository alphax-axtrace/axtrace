export type TraceyStatus = "READY" | "RUNNING" | "COMPLETED" | "FAILED";

export type EvidenceStatus = "Verified" | "Partial" | "Unverified";

export type EvidenceItem = {
  id: string;
  title: string;
  domain?: string;
  status: EvidenceStatus;
  url: string;
};

export type TraceyReport = {
  header: {
    title?: string;
    subtitle?: string;
    status: TraceyStatus;

    // ✅ Raw user input (what the user typed)
    userPrompt: string;

    // ✅ Optional internal/normalized query (can be different from user prompt)
    query?: string;

    modeLabel?: string;
    generatedAt?: string;
    latencyMs?: number;
    confidence?: number;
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

  confidenceModel?: {
    sourceConsistency?: string;
    contradictions?: number;
    evidenceDepth?: "Low" | "Moderate" | "High";
    score?: number;
  };

  audit?: {
    engine?: string;
    traceMode?: string;
    executionTimestamp?: string;
    decisionHash?: string;
    evidenceNodesQueried?: number;
  };
};
