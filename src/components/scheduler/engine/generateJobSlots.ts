import type { ContractRequirement, JobSlot, Outlet } from "../types";
import { dateAddDays, stableHash } from "./utils";

export function generateJobSlots(args: {
  weekStart: string; // YYYY-MM-DD (Mon)
  outlets: Outlet[];
  requirements: ContractRequirement[];
}): JobSlot[] {
  const { weekStart, outlets, requirements } = args;

  const outletMap = new Map(outlets.map((o) => [o.id, o]));

  const slots: JobSlot[] = [];
  for (const r of requirements) {
    const outlet = outletMap.get(r.outlet_id);
    if (!outlet) continue;

    const date = dateAddDays(weekStart, r.dow);

    for (let i = 0; i < r.required_headcount; i++) {
      const id = stableHash(`${weekStart}|${r.outlet_id}|${r.dow}|${r.shift}|${r.start}-${r.end}|${i}`);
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