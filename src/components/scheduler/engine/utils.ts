export function hhmmToMinutes(t: string): number {
  const [h, m] = t.split(":").map((x) => Number(x));
  return h * 60 + m;
}

export function minutesToHours(mins: number): number {
  return mins / 60;
}

export function durationHours(start: string, end: string): number {
  return minutesToHours(hhmmToMinutes(end) - hhmmToMinutes(start));
}

export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const as = hhmmToMinutes(aStart);
  const ae = hhmmToMinutes(aEnd);
  const bs = hhmmToMinutes(bStart);
  const be = hhmmToMinutes(bEnd);
  return as < be && bs < ae;
}

export function stableHash(input: string): string {
  // lightweight deterministic hash for slot ids
  let h = 0;
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

export function dowLabel(dow: number): string {
  return ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][dow] ?? String(dow);
}

export function dateAddDays(isoDate: string, add: number): string {
  const d = new Date(isoDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + add);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}