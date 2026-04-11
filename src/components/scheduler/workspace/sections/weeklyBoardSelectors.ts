/* ======================================================================
   weeklyBoardSelectors.ts
   PURPOSE: Simple selectors
   ====================================================================== */

export function getWorkerSlots(
  workerId: string,
  dayKey: string,
  map: Map<string, any[]>
) {
  return map.get(`${workerId}_${dayKey}`) ?? [];
}