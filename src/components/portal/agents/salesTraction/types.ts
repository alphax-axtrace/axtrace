/* ======================================================================
   src/components/portal/agents/salesTraction/types.ts
   ====================================================================== */

export type MovementStatus =
  | "needs_movement"
  | "follow_up_due"
  | "dormant"
  | "moving";

export type MovementPulseFilter =
  | "all"
  | "active"
  | "slowing"
  | "dormant";

export type MovementAction =
  | "visited"
  | "call"
  | "whatsapp"
  | "email"
  | "linkedin"
  | "follow_up"
  | "survey"
  | "note"
  | "photo"
  | "revive";

export type SalesTractionOwnerType =
  | "sales"
  | "sales_support"
  | "marketing";

export type SalesTractionOwner = {
  id: string;
  name: string;
  type: SalesTractionOwnerType;
};

export type SalesTractionScope = {
  id: string;
  label: string;
};

export type SalesTractionItem = {
  id: string;
  company: string;
  companyKey?: string;
  industry: string;
  initials: string;

  owner: SalesTractionOwner;
  status: MovementStatus;

  daysSinceMovement: number | null;

  painSignal: string;
  lastMove?: string;
  suggestedOpener?: string;
  suggestedNextMove: string;

  movementStatus?: string;
  movementNotes?: string;
  nextFollowUpAt?: string;
  lastFollowUpAt?: string;

  icpFit?: string;
  confidenceScore?: number;
  aiReadinessHint?: string;
  operationalComplexity?: string;
  operationalMaturity?: string;

  attackAngle?: string;
  recommendedAxtracePlan?: string;
  suggestedPainPoints?: string;
  suggestedCta?: string;
  suggestedNextAction?: string;

  operationalPainSignals?: string;
  manualProcessPain?: string;
  workforcePain?: string;
  reportingPain?: string;
  traceabilityPain?: string;
  managementVisibilityPain?: string;
  whatsappDependency?: string;

  whoFeelsThePain?: string;
  decisionMakerGuess?: string;

  weeklyStorytellingSummary?: string;
  meetingOpportunityScore?: number;

  validationStatus?: string;
  recordStatus?: string;

  sourceKey?: string;
  sourceRowIndex?: number;
  jobId?: string;

  building?: string;
  buildingBlock?: string;
  buildingAddress?: string;
  fieldVisitPriority?: string;
};

export type MovementPulse = {
  active: number;
  slowing: number;
  dormant: number;
};

export type SalesTractionData = {
  items: SalesTractionItem[];
  pulse: MovementPulse;
  scopes: SalesTractionScope[];
  selectedScopeId: string;
  selectedPulseFilter: MovementPulseFilter;
};

export type MoveConversationInput = {
  id: string;
  action: MovementAction;
};