/* ======================================================================
   src/components/scheduler/workspace/utils/quickAddTime.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared time options and formatting for Quick Add modal.

   DESIGN
   ----------------------------------------------------------------------
   - keep values in 24h format (backend safe)
   - display in 12h AM/PM (user friendly)
   - generate 15-minute time blocks
   - reusable across scheduler UI
   ====================================================================== */

const QUICK_ADD_START_MINUTES = 7 * 60;
const QUICK_ADD_END_MINUTES = 23 * 60 + 30;
const QUICK_ADD_TIME_STEP_MINUTES = 15;

function toTimeOption(totalMinutes: number): string {
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function buildQuickAddTimeOptions(): string[] {
  const options: string[] = [];

  for (
    let minutes = QUICK_ADD_START_MINUTES;
    minutes <= QUICK_ADD_END_MINUTES;
    minutes += QUICK_ADD_TIME_STEP_MINUTES
  ) {
    options.push(toTimeOption(minutes));
  }

  return options;
}

export const QUICK_ADD_TIME_OPTIONS: string[] = buildQuickAddTimeOptions();

export function formatTimeOptionLabel(value?: string | null): string {
  if (!value || typeof value !== "string") {
    return "";
  }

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

export function addHoursToTimeOption(
  startTime: string,
  durationHours: number,
): string | null {
  const startMinutes = toMinutes(startTime);

  if (startMinutes === null) {
    return null;
  }

  const targetMinutes = startMinutes + Math.round(durationHours * 60);

  let bestMatch: string | null = null;
  let bestDelta = Number.POSITIVE_INFINITY;

  for (const option of QUICK_ADD_TIME_OPTIONS) {
    const optionMinutes = toMinutes(option);
    if (optionMinutes === null) continue;
    if (optionMinutes <= startMinutes) continue;

    const delta = Math.abs(optionMinutes - targetMinutes);

    if (delta < bestDelta) {
      bestDelta = delta;
      bestMatch = option;
    }
  }

  return bestMatch;
}
