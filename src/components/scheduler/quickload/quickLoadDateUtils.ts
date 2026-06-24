export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function addDaysIsoDate(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);

  if (![year, month, day].every(Number.isFinite)) {
    return isoDate;
  }

  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);

  return toLocalIsoDate(date);
}

export function normalizeToSchedulerWeekStart(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);

  if (![year, month, day].every(Number.isFinite)) {
    return getSchedulerWeekStartDate();
  }

  const date = new Date(year, month - 1, day);
  return getSchedulerWeekStartDate(date);
}

export function getSchedulerWeekStartDate(date: Date = new Date()): string {
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;

  const monday = new Date(date);
  monday.setDate(date.getDate() + mondayOffset);

  return toLocalIsoDate(monday);
}

export function buildWeekIsoDates(startDate: string): string[] {
  const normalizedStartDate = normalizeToSchedulerWeekStart(startDate);

  return Array.from({ length: 7 }, (_, index) =>
    addDaysIsoDate(normalizedStartDate, index),
  );
}

export function getWeekEndDate(startDate: string): string {
  return addDaysIsoDate(normalizeToSchedulerWeekStart(startDate), 6);
}

export function isValidIsoDate(value: string): boolean {
  const [year, month, day] = value.split("-").map(Number);

  if (![year, month, day].every(Number.isFinite)) {
    return false;
  }

  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() + 1 === month &&
    date.getDate() === day
  );
}

export function compareIsoDates(a: string, b: string): number {
  return a.localeCompare(b);
}

export function normalizeIsoDateRange(input: {
  startDate: string;
  endDate: string;
}): {
  startDate: string;
  endDate: string;
} {
  if (!isValidIsoDate(input.startDate) || !isValidIsoDate(input.endDate)) {
    const weekStartDate = getSchedulerWeekStartDate();

    return {
      startDate: weekStartDate,
      endDate: getWeekEndDate(weekStartDate),
    };
  }

  if (compareIsoDates(input.startDate, input.endDate) <= 0) {
    return input;
  }

  return {
    startDate: input.endDate,
    endDate: input.startDate,
  };
}

export function buildIsoDateRange(input: {
  startDate: string;
  endDate: string;
  maxDays?: number;
}): string[] {
  const normalizedRange = normalizeIsoDateRange({
    startDate: input.startDate,
    endDate: input.endDate,
  });

  const maxDays = input.maxDays ?? 35;
  const dates: string[] = [];

  let currentDate = normalizedRange.startDate;

  while (
    compareIsoDates(currentDate, normalizedRange.endDate) <= 0 &&
    dates.length < maxDays
  ) {
    dates.push(currentDate);
    currentDate = addDaysIsoDate(currentDate, 1);
  }

  return dates;
}
