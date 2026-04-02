/* ======================================================================
   src/components/scheduler/workspace/utils/quickAddTime.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared time options and formatting for Quick Add modal.

   DESIGN
   ----------------------------------------------------------------------
   - keep values in 24h format (backend safe)
   - display in 12h AM/PM (user friendly)
   - reusable across scheduler UI
   ====================================================================== */

export const QUICK_ADD_TIME_OPTIONS: string[] = [
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "14:00",
  "16:00",
  "17:30",
  "18:00",
  "21:00", // 👈 this is your missing 9pm
  "22:00",
  "22:30",
  "23:30",
];

export function formatTimeOptionLabel(value: string): string {
  const match = value.match(/^(\d{2}):(\d{2})$/);
  if (!match) return value;

  const hour24 = Number(match[1]);
  const minute = match[2];

  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  return `${hour12}:${minute} ${suffix}`;
}