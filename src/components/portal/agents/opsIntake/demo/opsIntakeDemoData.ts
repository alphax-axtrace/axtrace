// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/demo/opsIntakeDemoData.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Demo data source for Ops Intake workspace.
//
// Responsibilities:
// - keep mock/demo operational data outside UI components
// - provide WhatsApp Inbox demo threads
// - provide per-thread conversation messages
// - support frontend-only UI contract freeze
//
// Non-responsibilities:
// - no backend call
// - no Dify call
// - no Twilio call
// - no persistence
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - ADD: operational WhatsApp inbox demo data
// - ADD: no response, replacement, MC, OT claim, receipt scenarios
// - ADD: dynamic conversation messages per thread
// ==============================================================================

export type OpsThreadStatus =
  | "critical"
  | "pending"
  | "reviewed"
  | "escalated";

export type OpsRiskLevel = "High" | "Medium" | "Low";

export type OpsChatMessage = {
  id: string;
  sender: string;
  time: string;
  text: string;
  side: "left" | "right";
  compact?: boolean;
};

export type OpsInboxThread = {
  id: string;
  title: string;
  subtitle: string;
  outlet: string;
  time: string;
  status: OpsThreadStatus;
  statusLabel: string;
  tags: string[];
  intent: string;
  worker: string;
  shift: string;
  impact: string;
  confidence: number;
  riskLevel: OpsRiskLevel;
  alertText: string;
  expectedReply: string;
  messages: OpsChatMessage[];
};

export type OpsInboxFilter = {
  label: string;
  value: string;
  active: boolean;
};

export const opsInboxFilters: OpsInboxFilter[] = [
  { label: "All", value: "28", active: true },
  { label: "Unread", value: "4", active: false },
  { label: "Critical", value: "1", active: false },
  { label: "No Reply", value: "6", active: false },
];

export const opsInboxThreads: OpsInboxThread[] = [
  {
    id: "TH-2024-0513-0001",
    title: "Alex Tan — No Response",
    subtitle: "Tonight shift",
    outlet: "Sukiya NEX",
    time: "10:32 AM",
    status: "critical",
    statusLabel: "Critical",
    tags: ["Sukiya NEX", "No Reply > 24h"],
    intent: "No Response / Absence",
    worker: "Alex Tan",
    shift: "Tonight Shift (May 13)",
    impact: "1 unfilled shift",
    confidence: 96,
    riskLevel: "High",
    alertText: "No response from Alex Tan for 26h",
    expectedReply: "Expected reply: Yesterday 10:00 PM",
    messages: [
      {
        id: "msg-001",
        sender: "Alex Tan",
        time: "Yesterday 8:12 PM",
        text: "Hi Kasen, I’m unable to work tonight due to sudden family matter.",
        side: "left",
      },
      {
        id: "msg-002",
        sender: "Alex Tan",
        time: "Yesterday 8:13 PM",
        text: "Sorry for the late notice.",
        side: "left",
        compact: true,
      },
      {
        id: "msg-003",
        sender: "Kasen (You)",
        time: "Yesterday 8:15 PM",
        text: "Ok noted Alex, will try to arrange replacement. Please keep me updated.",
        side: "right",
      },
    ],
  },
  {
    id: "TH-2024-0513-0002",
    title: "Replacement Request — Sukiya NEX",
    subtitle: "Need replacement for tonight shift",
    outlet: "Sukiya NEX",
    time: "10:28 AM",
    status: "pending",
    statusLabel: "Pending",
    tags: ["Sukiya NEX", "Replacement"],
    intent: "Replacement Request",
    worker: "Unassigned",
    shift: "Tonight Shift (May 13)",
    impact: "Replacement required",
    confidence: 88,
    riskLevel: "Medium",
    alertText: "Replacement still pending",
    expectedReply: "Expected owner update: Today 11:00 AM",
    messages: [
      {
        id: "msg-004",
        sender: "Eugene",
        time: "Today 10:28 AM",
        text: "Can help check who can cover Sukiya NEX tonight?",
        side: "left",
      },
      {
        id: "msg-005",
        sender: "Kasen (You)",
        time: "Today 10:29 AM",
        text: "Checking with available workers now.",
        side: "right",
      },
    ],
  },
  {
    id: "TH-2024-0513-0003",
    title: "MC Submission — Jason Lim",
    subtitle: "Medical certificate attached",
    outlet: "Ramen Champion",
    time: "10:15 AM",
    status: "reviewed",
    statusLabel: "Reviewed",
    tags: ["Ramen Champion", "MC"],
    intent: "MC Submission",
    worker: "Jason Lim",
    shift: "Morning Shift",
    impact: "Attendance update",
    confidence: 91,
    riskLevel: "Medium",
    alertText: "MC reviewed, attendance update required",
    expectedReply: "Expected action: Update record",
    messages: [
      {
        id: "msg-006",
        sender: "Jason Lim",
        time: "Today 10:12 AM",
        text: "Boss, I am sick today. I will send MC.",
        side: "left",
      },
      {
        id: "msg-007",
        sender: "Jason Lim",
        time: "Today 10:15 AM",
        text: "MC attached.",
        side: "left",
        compact: true,
      },
      {
        id: "msg-008",
        sender: "Kasen (You)",
        time: "Today 10:16 AM",
        text: "Received. Please rest well.",
        side: "right",
      },
    ],
  },
  {
    id: "TH-2024-0513-0004",
    title: "OT Claim Dispute — May Week 2",
    subtitle: "Overtime claim clarification",
    outlet: "Korean BBQ",
    time: "9:48 AM",
    status: "escalated",
    statusLabel: "Escalated",
    tags: ["Korean BBQ", "OT Claim"],
    intent: "OT Claim Dispute",
    worker: "Multiple workers",
    shift: "May Week 2",
    impact: "Payroll review",
    confidence: 82,
    riskLevel: "High",
    alertText: "OT claim needs supervisor verification",
    expectedReply: "Expected review: Today 3:00 PM",
    messages: [
      {
        id: "msg-009",
        sender: "Bea",
        time: "Today 9:48 AM",
        text: "Need to clarify OT claim for May Week 2. Hours do not match.",
        side: "left",
      },
      {
        id: "msg-010",
        sender: "Eugene",
        time: "Today 9:51 AM",
        text: "Escalate this and verify against Sling before payroll.",
        side: "left",
      },
      {
        id: "msg-011",
        sender: "Kasen (You)",
        time: "Today 9:55 AM",
        text: "Noted, I will check the outlet record.",
        side: "right",
      },
    ],
  },
  {
    id: "TH-2024-0513-0005",
    title: "Cindy Lee — Receipt",
    subtitle: "Dinner reimbursement",
    outlet: "Ramen Champion",
    time: "9:30 AM",
    status: "pending",
    statusLabel: "Pending",
    tags: ["Ramen Champion", "Receipt"],
    intent: "Receipt / Claims Intake",
    worker: "Cindy Lee",
    shift: "N/A",
    impact: "Claims review",
    confidence: 89,
    riskLevel: "Low",
    alertText: "Receipt pending finance review",
    expectedReply: "Expected action: Validate receipt",
    messages: [
      {
        id: "msg-012",
        sender: "Cindy Lee",
        time: "Today 9:30 AM",
        text: "Hi, submitting dinner reimbursement receipt.",
        side: "left",
      },
      {
        id: "msg-013",
        sender: "Kasen (You)",
        time: "Today 9:32 AM",
        text: "Received. Finance will review.",
        side: "right",
      },
    ],
  },
];