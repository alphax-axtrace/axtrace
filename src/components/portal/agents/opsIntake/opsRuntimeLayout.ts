// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/opsRuntimeLayout.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Shared layout contract for Ops Intake runtime workspaces.
//
// Responsibilities:
// - centralize Ops Intake runtime layout sizing
// - remove magic-number layout drift from section components
// - standardize AI Review sidebar / table / inspector proportions
// - support future Projection / Action Center / Audit Replay reuse
//
// Non-responsibilities:
// - no rendering
// - no business logic
// - no backend integration
// - no Dify execution
// - no Twilio execution
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - ADD: centralized Ops Intake runtime layout tokens
// - ADD: AI Review three-panel width contract
// - ADD: workspace minimum height token
// ==============================================================================

export const OPS_RUNTIME_LAYOUT = {
  viewportOffset: "48px",

  workspaceMinHeight: "520px",

  review: {
    sidebarWidth: "250px",
    minTableWidth: "720px",
    inspectorWidth: "470px",
  },
} as const;