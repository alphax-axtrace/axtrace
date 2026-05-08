// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/opsRuntimeLayout.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Shared runtime layout + density + table contracts for Ops Intake.
//
// Responsibilities:
// - centralize runtime shell sizing
// - centralize review runtime sizing
// - centralize runtime table contracts
// - standardize operational density
// - prevent layout drift across runtime workspaces
// - support future Projection / Action Center / Audit Replay reuse
//
// Non-responsibilities:
// - no rendering
// - no business logic
// - no backend integration
// ==============================================================================

export const OPS_RUNTIME_LAYOUT = {
  viewportOffset: "48px",

  workspaceMinHeight: "520px",

  review: {
    sidebarWidth: "250px",
    minTableWidth: "720px",
    inspectorWidth: "470px",
  },

  reviewTable: {
    columns:
      "34px 58px 1.45fr 1.05fr 0.78fr 0.9fr 120px 92px 64px",

    rowHeight: "56px",

    headerHeight: "44px",
  },

  reviewInspector: {
    extractionColumns: "1fr 1.35fr 120px 52px",
  },

  runtimeSpacing: {
    panelPadding: "16px",
    compactGap: "8px",
    runtimeGap: "12px",
  },
} as const;