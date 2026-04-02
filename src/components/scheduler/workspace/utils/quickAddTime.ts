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
  "07:30",  
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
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
export function toMinutes(value: string): number | null {
  const match = value.match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return null;
  }

  return hour * 60 + minute;
}

export function getEndTimeOptionsAfter(startTime: string): string[] {
  const startMinutes = toMinutes(startTime);

  if (startMinutes === null) {
    return QUICK_ADD_TIME_OPTIONS;
  }

  return QUICK_ADD_TIME_OPTIONS.filter((time) => {
    const endMinutes = toMinutes(time);
    return endMinutes !== null && endMinutes > startMinutes;
  });
}