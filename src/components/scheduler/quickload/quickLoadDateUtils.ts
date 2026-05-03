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
    addDaysIsoDate(normalizedStartDate, index)
  );
}

export function getWeekEndDate(startDate: string): string {
  return addDaysIsoDate(normalizeToSchedulerWeekStart(startDate), 6);
}