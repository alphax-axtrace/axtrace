// src/components/scheduler/shared/availabilityCommunication.ts

import type { QuickLoadAvailabilityOverlay } from "../quickload/availabilityTypes";
import type {
  QuickLoadShift,
  QuickLoadWorkerWeekRow,
} from "../quickload/types";

export type AvailabilityCommunicationChannel =
  | "whatsapp"
  | "wechat"
  | "clipboard";

export type AvailabilityCommunicationLabels = {
  title: string;
  period: string;
  fullDay: string;
  after: string;
  before: string;
  off: string;
  leave: string;
  school: string;
  needHelp: string;
};

type BuildAvailabilityCommunicationTextInput = {
  rows: QuickLoadWorkerWeekRow[];
  labels: AvailabilityCommunicationLabels;
  channel?: AvailabilityCommunicationChannel;
  locale?: string;
};

function formatDayMonthYear(isoDate: string, locale: string): string {
  const date = new Date(isoDate);

  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatWeekday(isoDate: string, locale: string): string {
  const date = new Date(isoDate);

  const dayMonth = date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
  });

  const weekday = date.toLocaleDateString(locale, {
    weekday: "short",
  });

  return `${dayMonth} ${weekday}`;
}

function buildPeriodLabel(input: {
  template: string;
  start: string;
  end: string;
}): string {
  return input.template
    .replace("{start}", input.start)
    .replace("{end}", input.end);
}

function buildAvailabilityValue(input: {
  overlay?: QuickLoadAvailabilityOverlay;
  labels: AvailabilityCommunicationLabels;
}): string {
  const { overlay, labels } = input;

  if (!overlay) {
    return labels.fullDay;
  }

  if (overlay.mode === "ALL_DAY") {
    return labels.fullDay;
  }

  if (overlay.mode === "AFTER") {
    return `${labels.after} ${overlay.start ?? ""}`.trim();
  }

  if (overlay.mode === "BEFORE") {
    return `${labels.before} ${overlay.end ?? ""}`.trim();
  }

  if (overlay.mode === "BETWEEN" && overlay.displayType === "constraint") {
    return `${labels.school} ${overlay.start ?? ""}-${overlay.end ?? ""}`.trim();
  }

  if (overlay.mode === "BETWEEN") {
    return `${overlay.start ?? ""}-${overlay.end ?? ""}`.trim();
  }

  if (overlay.mode === "OFF" || overlay.mode === "UNAVAILABLE") {
    return labels.off;
  }

  if (overlay.mode === "LEAVE") {
    return labels.leave;
  }

  if (overlay.mode === "NEED_HELP") {
    return labels.needHelp;
  }

  return overlay.label;
}

function formatShiftTime(shift: QuickLoadShift): string {
  if (!shift.start || !shift.end) {
    return "";
  }

  return `${shift.start} - ${shift.end}`;
}

function formatShiftDuration(shift: QuickLoadShift): string {
  if (!Number.isFinite(shift.durationHours) || shift.durationHours <= 0) {
    return "";
  }

  return `${shift.durationHours}h`;
}

function getShiftLabel(shift: QuickLoadShift): string {
  return (
    shift.outletName ||
    shift.outletShortCode ||
    shift.outletId ||
    shift.shift ||
    ""
  ).trim();
}

function buildRuntimeShiftValue(input: {
  shifts: QuickLoadShift[];
  labels: AvailabilityCommunicationLabels;
}): string {
  const { shifts, labels } = input;

  if (shifts.length === 0) {
    return "";
  }

  if (shifts.every((shift) => shift.isOff)) {
    return labels.off;
  }

  return shifts
    .filter((shift) => !shift.isOff)
    .map((shift) =>
      [formatShiftTime(shift), formatShiftDuration(shift), getShiftLabel(shift)]
        .filter(Boolean)
        .join(" - "),
    )
    .filter(Boolean)
    .join(" / ");
}

function isBeforeToday(isoDate: string): boolean {
  const today = new Date();
  const target = new Date(isoDate);

  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);

  return target < today;
}

function buildScheduleValue(input: {
  date: string;
  overlay?: QuickLoadAvailabilityOverlay;
  shifts: QuickLoadShift[];
  labels: AvailabilityCommunicationLabels;
}): string {
  const runtimeValue = buildRuntimeShiftValue({
    shifts: input.shifts,
    labels: input.labels,
  });

  if (runtimeValue) {
    return runtimeValue;
  }

  if (isBeforeToday(input.date)) {
    return "";
  }

  return buildAvailabilityValue({
    overlay: input.overlay,
    labels: input.labels,
  });
}

export function buildAvailabilityCommunicationText(
  input: BuildAvailabilityCommunicationTextInput,
): string {
  const { rows, labels, locale = "en-SG" } = input;

  const lines: string[] = [];

  const allDates = rows
    .flatMap((row) => row.days.map((day) => day.date))
    .filter(Boolean)
    .sort();

  const firstDate = allDates[0];
  const lastDate = allDates[allDates.length - 1];

  if (firstDate && lastDate) {
    const formattedStart = formatDayMonthYear(firstDate, locale);
    const formattedEnd = formatDayMonthYear(lastDate, locale);

    lines.push(labels.title);
    lines.push(
      buildPeriodLabel({
        template: labels.period,
        start: formattedStart,
        end: formattedEnd,
      }),
    );
    lines.push("");
  }

  rows.forEach((row) => {
    const normalizedWorkerId = row.worker.id.trim().toUpperCase();

    if (
      normalizedWorkerId.includes("MISC_CREW") ||
      normalizedWorkerId.includes("MISC")
    ) {
      return;
    }

    if (!row.worker.active) {
      return;
    }

    lines.push(row.worker.name);

    row.days.forEach((day) => {
      const overlay = day.availability?.[0];
      const weekday = formatWeekday(day.date, locale);

      const value = buildScheduleValue({
        date: day.date,
        overlay,
        shifts: day.shifts,
        labels,
      });

      lines.push(value ? `${weekday} - ${value}` : weekday);
    });

    lines.push("");
  });

  return lines.join("\n").trim();
}
