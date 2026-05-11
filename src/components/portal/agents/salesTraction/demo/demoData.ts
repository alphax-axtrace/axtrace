/* ======================================================================
   src/components/portal/agents/salesTraction/demo/demoData.ts
   ====================================================================== */

import type {
  SalesTractionItem,
  SalesTractionOwner,
} from "../types";

export const SALES_TRACTION_OWNERS: SalesTractionOwner[] = [
  { id: "all", name: "All Sales", type: "sales" },
  { id: "sales_daniel_tan", name: "Daniel Tan", type: "sales" },
  { id: "sales_sarah_lim", name: "Sarah Lim", type: "sales" },
  { id: "sales_jason_wong", name: "Jason Wong", type: "sales" },
  { id: "support_queue", name: "Sales Support Queue", type: "sales_support" },
  { id: "marketing_queue", name: "Marketing Queue", type: "marketing" },
];

const daniel = SALES_TRACTION_OWNERS[1];
const sarah = SALES_TRACTION_OWNERS[2];
const jason = SALES_TRACTION_OWNERS[3];
const support = SALES_TRACTION_OWNERS[4];
const marketing = SALES_TRACTION_OWNERS[5];

export const SALES_TRACTION_DEMO_ITEMS: SalesTractionItem[] = [
  {
    id: "abc-precision",
    company: "ABC Precision Pte Ltd",
    industry: "Manufacturing",
    initials: "ABC",
    owner: daniel,
    status: "needs_movement",
    daysSinceMovement: 4,
    painSignal: "Manual reporting delays, overtime reporting",
    suggestedOpener: "How are reports consolidated today?",
    suggestedNextMove: "Call operations manager",
  },
  {
    id: "hilton-orchard",
    company: "Hilton Orchard Singapore",
    industry: "Hospitality",
    initials: "H",
    owner: sarah,
    status: "follow_up_due",
    daysSinceMovement: 2,
    painSignal: "Housekeeping manpower shortage",
    lastMove: "Shared case study",
    suggestedNextMove: "Ask about staffing coordination issue",
  },
  {
    id: "buildmax",
    company: "BuildMax Engineering",
    industry: "Construction",
    initials: "BM",
    owner: jason,
    status: "dormant",
    daysSinceMovement: 12,
    painSignal: "Project delays, supplier coordination",
    suggestedNextMove: "Ask supplier coordination challenge",
  },
  {
    id: "metro-electrical",
    company: "Metro Electrical Pte Ltd",
    industry: "Engineering",
    initials: "ME",
    owner: daniel,
    status: "moving",
    daysSinceMovement: 1,
    painSignal: "Site update visibility",
    lastMove: "Discovery call completed",
    suggestedNextMove: "Send proposal outline",
  },
  {
    id: "sg-freight",
    company: "SG Freight Systems",
    industry: "Logistics",
    initials: "SG",
    owner: support,
    status: "needs_movement",
    daysSinceMovement: 8,
    painSignal: "Inventory visibility and manual coordination",
    suggestedOpener: "How are shipment exceptions escalated today?",
    suggestedNextMove: "Share relevant case study",
  },
  {
    id: "orchard-clinic",
    company: "Orchard Clinic Group",
    industry: "Healthcare",
    initials: "OC",
    owner: marketing,
    status: "needs_movement",
    daysSinceMovement: 3,
    painSignal: "Manual appointment coordination",
    suggestedOpener: "How are front-desk exceptions handled today?",
    suggestedNextMove: "Qualify operational pain before assigning to sales",
  },
];