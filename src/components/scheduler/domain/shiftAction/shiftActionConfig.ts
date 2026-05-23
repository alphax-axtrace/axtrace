/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/domain/shiftAction/shiftActionConfig.ts

   PURPOSE
   ----------------------------------------------------------------------
   Feature toggles for Scheduler Shift Action domain.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-23
   - ADD: feature toggle for temporarily disabling worker replacement selection
   - KEEP: existing assignment logic unchanged
   - RESULT: Select as Replacement / Alternative Select can be disabled without deleting logic

   CHAIN FLOW
   ----------------------------------------------------------------------
   WorkerPicker
   → shiftActionConfig
   → disable select replacement UI
   ====================================================================== */

export const shiftActionFeatureFlags = {
    disableSelectAsReplacement: true,
} as const;