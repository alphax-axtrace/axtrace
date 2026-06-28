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
   - support overnight shifts by allowing next-day end times
   - reusable across scheduler UI
   ====================================================================== */

const QUICK_ADD_START_MINUTES = 7 * 60;
const QUICK_ADD_END_MINUTES = 23 * 60 + 30;
const QUICK_ADD_OVERNIGHT_END_MINUTES = 6 * 60;
const QUICK_ADD_DAY_MINUTES = 24 * 60;
const QUICK_ADD_TIME_STEP_MINUTES = 15;

function toTimeOption(totalMinutes: number): string {
  const normalizedMinutes =
    ((totalMinutes % QUICK_ADD_DAY_MINUTES) + QUICK_ADD_DAY_MINUTES) %
    QUICK_ADD_DAY_MINUTES;

  const hour = Math.floor(normalizedMinutes / 60);
  const minute = normalizedMinutes % 60;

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

  for (
    let minutes = 0;
    minutes <= QUICK_ADD_OVERNIGHT_END_MINUTES;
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

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }

  return hour * 60 + minute;
}

function toComparableEndMinutes(
  startMinutes: number,
  endMinutes: number,
): number {
  if (endMinutes <= startMinutes) {
    return endMinutes + QUICK_ADD_DAY_MINUTES;
  }

  return endMinutes;
}

export function getEndTimeOptionsAfter(startTime: string): string[] {
  const startMinutes = toMinutes(startTime);

  if (startMinutes === null) {
    return QUICK_ADD_TIME_OPTIONS;
  }

  return QUICK_ADD_TIME_OPTIONS.filter((time) => {
    const endMinutes = toMinutes(time);
    if (endMinutes === null) return false;

    const comparableEndMinutes = toComparableEndMinutes(
      startMinutes,
      endMinutes,
    );

    return comparableEndMinutes > startMinutes;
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

    const comparableOptionMinutes = toComparableEndMinutes(
      startMinutes,
      optionMinutes,
    );

    if (comparableOptionMinutes <= startMinutes) continue;

    const delta = Math.abs(comparableOptionMinutes - targetMinutes);

    if (delta < bestDelta) {
      bestDelta = delta;
      bestMatch = option;
    }
  }

  return bestMatch;
}
