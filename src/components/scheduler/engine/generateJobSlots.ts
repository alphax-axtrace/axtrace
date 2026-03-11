/* ======================================================================
   src/components/scheduler/engine/generateJobSlots.ts

   PURPOSE
   ----------------------------------------------------------------------
   Generate scheduler job slots from outlet + requirement inputs.

   This engine supports:
   - demo requirements using weekStart + dow fallback date generation
   - real requirements using explicit requirement.date when provided
   - stable multi-slot generation based on required_headcount

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-10
   - ✅ ADD: file header and CHANGELOG
   - ✅ KEEP: existing demo slot generation behavior
   - ✅ ADD: explicit requirement.date support for real scheduler master data
   - ✅ KEEP: additive MVP-safe slot generation path

   2026-03-11
   - ✅ UPDATE: clarify weekStart semantics as Monday anchor / fallback base date
   - ✅ KEEP: explicit requirement.date as highest-priority source of slot date
   - ✅ KEEP: stable slot id generation for weekly scheduler compatibility
   ====================================================================== */

import type { ContractRequirement, JobSlot, Outlet } from "../types";
import { dateAddDays, stableHash } from "./utils";

function toDowNumber(value: unknown): number | null {
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 6
  ) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const asNumber = Number(trimmed);
    if (Number.isInteger(asNumber) && asNumber >= 0 && asNumber <= 6) {
      return asNumber;
    }
  }

  return null;
}

function pickRequirementDate(args: {
  requirement: ContractRequirement;
  weekStart: string;
}): string {
  const { requirement, weekStart } = args;

  const explicitDate =
    "date" in requirement && typeof requirement.date === "string"
      ? requirement.date.trim()
      : "";

  if (explicitDate) {
    return explicitDate;
  }

  const dowNumber = toDowNumber(requirement.dow);
  if (dowNumber !== null) {
    return dateAddDays(weekStart, dowNumber);
  }

  return weekStart;
}

export function generateJobSlots(args: {
  weekStart: string; // YYYY-MM-DD Monday anchor / fallback base date
  outlets: Outlet[];
  requirements: ContractRequirement[];
}): JobSlot[] {
  const { weekStart, outlets, requirements } = args;

  const outletMap = new Map(outlets.map((o) => [o.id, o]));
  const slots: JobSlot[] = [];

  for (const r of requirements) {
    const outlet = outletMap.get(r.outlet_id);
    if (!outlet) continue;

    const date = pickRequirementDate({
      requirement: r,
      weekStart,
    });

    for (let i = 0; i < r.required_headcount; i++) {
      const id = stableHash(
        `${date}|${r.outlet_id}|${String(r.dow)}|${r.shift}|${r.start}-${r.end}|${i}`
      );

      slots.push({
        id,
        outlet_id: r.outlet_id,
        outlet_name: outlet.name,
        dow: r.dow,
        date,
        shift: r.shift,
        start: r.start,
        end: r.end,
        required_skills: r.required_skills,
        status: "UNASSIGNED",
        flags: [],
      });
    }
  }

  return slots;
}