import type {
  QuickLoadAvailabilityMode,
  QuickLoadAvailabilityOverlay,
} from "./availabilityTypes";

type AvailabilityMode = QuickLoadAvailabilityMode;

export type RawAvailabilityEntry = {
  worker_id?: string;
  workerId?: string;
  date?: string;

  availability_mode?: AvailabilityMode;
  mode?: AvailabilityMode;

  start_time?: string;
  start?: string;

  end_time?: string;
  end?: string;

  note?: string;
  remarks?: string;
};

const STANDBY_START = "11:00";
const STANDBY_END = "23:00";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function calculateDurationHours(
  start?: string,
  end?: string
): number | undefined {
  if (!start || !end) return undefined;

  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);

  if (![sh, sm, eh, em].every(Number.isFinite)) return undefined;

  const startMinutes = sh * 60 + sm;
  let endMinutes = eh * 60 + em;

  if (endMinutes <= startMinutes) endMinutes += 24 * 60;

  return Math.round(((endMinutes - startMinutes) / 60) * 10) / 10;
}

function looksLikeSchool(note: string): boolean {
  const value = note.toUpperCase();

  return (
    value.includes("SCHOOL") ||
    value.includes("CLASS") ||
    value.includes("COLLEGE") ||
    value.includes("UNI") ||
    value.includes("UNIVERSITY") ||
    value.includes("LESSON")
  );
}

export function buildAvailabilityOverlay(
  entry: RawAvailabilityEntry
): QuickLoadAvailabilityOverlay | null {
  const workerId = text(entry.worker_id) || text(entry.workerId);
  const date = text(entry.date);

  if (!workerId || !date) return null;

  const mode = entry.availability_mode || entry.mode;
  if (!mode) return null;

  const start = text(entry.start_time) || text(entry.start);
  const end = text(entry.end_time) || text(entry.end);
  const note = text(entry.note) || text(entry.remarks);

  if (mode === "ALL_DAY") {
    return {
      workerId,
      date,
      mode,
      start: STANDBY_START,
      end: STANDBY_END,
      durationHours: 12,
      label: "IHM - STANDBY",
      displayType: "standby",
    };
  }

  if (mode === "AFTER") {
    const availableStart = start || STANDBY_START;

    return {
      workerId,
      date,
      mode,
      start: availableStart,
      end: STANDBY_END,
      durationHours: calculateDurationHours(availableStart, STANDBY_END),
      label: "IHM - STANDBY",
      displayType: "standby",
    };
  }

  if (mode === "BEFORE") {
    const availableEnd = end || STANDBY_END;

    return {
      workerId,
      date,
      mode,
      start: STANDBY_START,
      end: availableEnd,
      durationHours: calculateDurationHours(STANDBY_START, availableEnd),
      label: "IHM - STANDBY",
      displayType: "standby",
    };
  }

if (mode === "BETWEEN") {
  const isSchool = looksLikeSchool(note);

  return {
    workerId,
    date,
    mode,
    start,
    end,
    durationHours: calculateDurationHours(start, end),
    label: isSchool ? "SCHOOL" : "IHM - STANDBY",
    displayType: isSchool ? "constraint" : "standby",
  };
}

  if (mode === "UNAVAILABLE") {
    if (start || end || looksLikeSchool(note)) {
      return {
        workerId,
        date,
        mode,
        start,
        end,
        durationHours: calculateDurationHours(start, end),
        label: "SCHOOL",
        displayType: "constraint",
      };
    }

    return {
      workerId,
      date,
      mode,
      label: "OFF DAY",
      displayType: "unavailable",
    };
  }

if (mode === "OFF" || mode === "LEAVE") {
  return {
    workerId,
    date,
    mode,
    label: "OFF DAY",
    displayType: "unavailable",
  };
}

  if (mode === "NEED_HELP") {
    return {
      workerId,
      date,
      mode,
      label: "NEED HELP",
      displayType: "warning",
    };
  }

  return null;
}