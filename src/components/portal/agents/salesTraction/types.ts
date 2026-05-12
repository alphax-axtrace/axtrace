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
  | "call"
  | "whatsapp"
  | "email"
  | "linkedin"
  | "follow_up"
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
  industry: string;
  initials: string;
  owner: SalesTractionOwner;
  status: MovementStatus;
  daysSinceMovement: number;
  painSignal: string;
  lastMove?: string;
  suggestedOpener?: string;
  suggestedNextMove: string;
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