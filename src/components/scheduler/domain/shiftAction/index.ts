/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/domain/shiftAction/index.ts

   PURPOSE
   ----------------------------------------------------------------------
   Public export surface for Scheduler Shift Action domain.

   Responsible for:
   - keeping imports clean
   - preventing UI files from importing internal files one by one
   - supporting gradual migration from old Scheduler UI files

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-23
   - ADD: domain barrel export
   - KEEP: migration additive and backward compatible
   - RESULT: WorkerPicker can import from one stable path

   CHAIN FLOW
   ----------------------------------------------------------------------
   WorkerPicker
   → scheduler/domain/shiftAction
   → getShiftActionViewModel()
   ====================================================================== */

export * from "./shiftActionTypes";
export * from "./shiftActionRules";
export * from "./shiftActionState";
export * from "./shiftActionViewModel";
export * from "./shiftActionConfig";