/* ======================================================================
   src/i18n/dictionaries/en/workspace.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: workspace UI labels for Asset / Scheduler / shared operational views
   - ADD: JSON toggle, KPI labels, table headers, CTA labels
   - KEEP: shell-level UI text only

   2026-03-23 (update)
   - ADD: remaining workspace shell strings used by WorkspaceCanvas
   - ADD: TRACEY fallback narrative labels for multilingual workspace shell
   - ADD: computing / execution / governance helper labels
   - KEEP: dictionary-only update, no logic impact

   2026-04-04
   - REFACTOR: split Control Tower domain strings into dedicated controlTower.ts
   - KEEP: workspace dictionary focused on shared shell / cross-agent labels
   ====================================================================== */

const workspace = {
  /* ===== SHARED ===== */
  confidence: "Confidence",
  executiveSummary: "Executive Summary",
  findings: "Findings",
  nextActions: "Next Actions",
  viewGeneratedJson: "View generated JSON",
  hideGeneratedJson: "Hide generated JSON",
  noFindingsReturned: "No findings returned.",
  mobileDesktopJsonHint:
    "Mobile cards on small screens • full table on desktop • JSON available below",
  computing: "computing…",

  /* ===== ASSET ===== */
  assetAgentOutput: "Asset Agent Output",
  prompt: "Prompt",
  revenueExposure: "Revenue Exposure",
  exposure: "Exposure",
  opportunityValue: "Opportunity Value",
  opportunity: "Opportunity",
  generateOutreachEmail: "Generate outreach email",
  createServiceSchedule: "Create service schedule",
  exportCsv: "Export CSV",
  expiringUnder6m: "Expiring < 6m",
  atRiskCustomers: "At-risk customers",
  potentialValue: "Potential value",
  dataConfidence: "Data confidence",
  installedAssetsNearExpiry: "Installed assets near expiry",
  inventoryItemsAging: "Inventory items aging",
  asset: "Asset",
  customer: "Customer",
  country: "Country",
  model: "Model",
  install: "Install",
  warrantyExpiry: "Warranty Expiry",
  lastService: "Last Service",
  sku: "SKU",
  qty: "Qty",
  aging: "Aging",
  agingDays: "Aging Days",
  unitCost: "Unit Cost",
  stockValue: "Stock Value",

  /* ===== SCHEDULER ===== */
  week: "Week",
  unassigned: "Unassigned",
  filled: "Filled",
  totalSlots: "Total Slots",
  unassignedSlotsSample: "Unassigned Slots (sample)",
  openBoardInspectAssign: "Open Board → Inspect → Assign to close gaps",
  noUnassignedListReturned: "No unassigned list returned.",
  topRuleConflicts: "Top Rule Conflicts",
  ruleConflictsHint: "Common blockers detected from scheduler output",
  blocker: "Blocker",
  affected: "Affected",
  noBlockersReturned: "No blockers returned.",
  openBoard: "Open Board",
  showGapsNextWeek: "Show gaps next week",
  inspectConflicts: "Inspect conflicts",
  autofillWithFairness: "Auto-fill with fairness",

  /* ===== TRACEY / FALLBACK NARRATIVE ===== */
  executionInProgress: "Execution in progress",
  aiTraceabilityInquiry: "AI Traceability Inquiry",
  traceyGeneratingDecisionBrief:
    "TRACEY is generating a traceable decision brief with evidence linkage.",
  noDecisionBriefReturned: "No decision brief returned.",
  unverifiableAiDecisionsRisk:
    "Unverifiable AI decisions create governance exposure.",
  waitWhileTraceyCompiles:
    "Please wait while TRACEY compiles evidence and governance checks.",
  adoptStructuredAiTraceability:
    "Adopt structured AI traceability before scaling enterprise deployment.",
  collectingEvidence: "Collecting evidence…",
  checkingPolicyAlignment: "Checking policy alignment…",
  preparingAuditMetadata: "Preparing audit metadata…",
  improvesAuditDefensibility: "Improves audit defensibility",
  enablesStructuredEvidenceLinkage: "Enables structured evidence linkage",
  supportsRegulatoryAlignment: "Supports regulatory alignment",
  reducingHallucinationRisk: "Reducing hallucination risk…",
  validatingConsistency: "Validating consistency…",
  detectingContradictions: "Detecting contradictions…",
  reducesHallucinationRisk: "Reduces hallucination risk",
  improvesAccountability: "Improves accountability",
  enhancesTransparency: "Enhances transparency",
  preparingCustomerReadyNarrative: "Preparing customer-ready narrative…",
  summarizingBusinessImpact: "Summarizing business impact…",
  generatingTrustScore: "Generating trust score…",
  buildsStakeholderTrust: "Builds stakeholder trust",
  acceleratesEnterpriseAdoption: "Accelerates enterprise adoption",
  strengthensGovernancePositioning: "Strengthens governance positioning",

  /* ===== SHARED WORKSPACE / SHELL ===== */
  controlTower: "Control Tower",
  smartFactory: "Smart Factory",
  overview: "Overview",
  attentionView: "Attention",
  lastUpdated: "Last updated",

  access: {
    deniedTitle: "Access denied",
    checking: "Checking workspace access...",
    provisionedHint:
      "Please sign in with a provisioned account for this tenant.",
    reason: {
      loginRequired: "Login required.",
      userNotProvisioned: "Your account is not provisioned for this workspace.",
      userInactive: "Your account is inactive.",
      tenantMismatch: "Your account does not belong to this tenant.",
      accessCheckFailed: "Unable to verify workspace access right now.",
      default: "You do not have access to this workspace.",
    },
    actions: {
      retry: "Retry",
      returnToLogin: "Return to login",
    },
  },
};

export default workspace;
